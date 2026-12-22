import { gearMultiplier } from '../equipment/traits.js'
import { equippedBase } from '../equipment/items.js'
import { payout, health } from '../core/balance.js'
import { toast, beep } from '../ui/feedback.js'
import { repaint } from '../equipment/bag.js'
import { drop, slotsUsed } from '../equipment/items.js'
import { relicDrop } from '../world/rewards.js'
import { heal, startCombat, trigger } from './effects.js'
import { hitTarget, recordDamage, summarize } from './events.js'
import { quest } from '../camp/model.js'
import { impact, defeated } from './impacts.js'
import { area, regions, lord, bossReady, moveStage } from '../world/model.js'
import { max, stat } from '../character/stats.js'
import { panel } from '../ui/pages.js'
import { resultPanel } from '../ui/sheets.js'
import { draw } from '../render/battle.js'
import { save } from '../core/persistence.js'
import { $, D } from '../ui/dom.js'
import { runtime, encounter } from '../core/session.js'
import { s } from '../core/save.js'
import { updateScene, clearStage } from '../world/map.js'
import { resetMotion } from './motion.js'
import { grove } from '../render/bosses.js'
let mobs = [],
  result = null

function spawn(b = false, nextWave = false) {
  grove.reset()
  resetMotion()
  updateScene()
  mobs = (b ? [8] : [3, s.total % 4 ? 7 : 6]).map((k, i) => {
    let m = health(s.stage, b, i === 1)
    return {
      k,
      b,
      h: m,
      m,
      a: 1.8 + i * 0.95,
      age: 0,
      strikes: 0,
      lastHeavy: false,
      x: b ? 289 : i ? 531 : 444,
      fire: 0,
      burn: 0,
      embers: 0,
      shock: 0,
      chargedFor: 0,
      frozen: 0,
      flash: -5,
    }
  })
  runtime.e = mobs[0]
  if (b) $('#scene').classList.add('kingFight')
  runtime.hit = 0.65
  if (!nextWave) runtime.shield = 0
  runtime.wait = encounter.dead = 0
  encounter.elapsed = 0
  startCombat(b)
  runtime.fx = []
}
function pop(v, x, y, c = '#ffe367') {
  runtime.fx.push({ v, x, y, c, t: runtime.t, crit: String(v).endsWith('!') })
}
function finish(win, loot = '') {
  result = {
    rest: { seconds: 0, gold: 0, xp: 0 },
    win,
    loot,
    stage: s.stage,
    remaining: runtime.e.h,
    percent: Math.ceil((runtime.e.h / runtime.e.m) * 100),
    elapsed: encounter.elapsed.toFixed(1),
    taken: encounter.report.taken,
    stats: summarize(encounter.report, encounter.elapsed),
    reason: win ? '' : encounter.cause || '时间耗尽',
  }
  if (win) clearStage()
  save()
  D.close()
  $('#conditions').innerHTML = ''
  $('#conditions').v = ''
  grove.win()
  draw()
  showResult()
}
function showResult() {
  resultPanel()
}
function continueFight(retry) {
  if (!result) return
  if (retry && result.win) moveStage(result.stage)
  result = null
  s.hp = max()
  spawn()
  panel(2)
  save()
  if (retry) challenge()
}
function damage(n, c, m = runtime.e, source = '普攻', critical = false, drain = 0) {
  if (!m.h || runtime.wait || result) return
  const basic = source === '普攻'
  if (critical && equippedBase(7)) n = Math.round(n * 1.15)
  if (!basic) n = Math.round(n * gearMultiplier(source, s.gear, s.copies))
  const actual = hitTarget(m, n, m.b && area() === 1 && m.age % 8 < 2)
  if (m.b) recordDamage(encounter.report, source, actual, critical)
  m.flash = runtime.t
  impact(
    m,
    actual,
    c,
    basic ? 'sword' : ['反伤', '灼烧', '感电'].includes(source) ? 'other' : 'spell',
    source,
  )
  if (basic) heal(Math.round((actual * stat(4)) / 100), 45, 171)
  if (drain) heal(Math.round(actual * drain), 47, 151)
  const lethal = !m.h
  if (basic) {
    trigger('attack', { m, critical })
    if (critical && m.h) trigger('crit', { m })
  }
  // A nested discharge settles its own kill.
  if (!lethal) return
  m.down = runtime.t
  let oldCount = s.bag.length
  quest(m.b)
  s.total++
  s.kills++
  const rewardAmount = payout(s.stage, m.b)
  s.bank += rewardAmount.gold
  s.ex += rewardAmount.xp
  trigger('kill', { m })
  if (m.b) {
    let reward = relicDrop()
    defeated(m, oldCount)
    finish(true, reward)
    return
  }
  s.count = Math.min(5, s.count + 1)
  s.huntKills++
  if (s.huntKills % 7 == 0)
    drop([5, 6, 2, 14, 15, 16, 17, 18, 0, 4, 9, 11, 7, 8][Math.floor(s.huntKills / 7 - 1) % 14])
  if (s.huntKills % 5 === 0) {
    let i = [0, 1, 4, 0, 3, 2, 5][(s.huntKills / 5 - 1) % 7]
    if (s.stock[i] || s.socket === i || slotsUsed() < s.capacity) {
      s.stock[i]++
      repaint()
    }
  }
  defeated(m, oldCount)
  let next = mobs.find((z) => z.h)
  if (next) runtime.e = next
  else runtime.wait = 0.78
}
function challenge() {
  if (result || encounter.dead) return
  if (runtime.e.b) {
    spawn()
    toast('已返回' + regions[area()])
    return
  }
  if (!bossReady()) {
    toast(lord() + ' · 再击败 ' + (5 - s.count) + ' 只怪物')
    return
  }
  document.querySelectorAll('.bounty').forEach((el) => el.remove())
  spawn(true)
  s.hp = max()
  runtime.cool.fill(0)
  panel(2)
  beep(125)
}
export { result, mobs, pop, damage, spawn, finish, challenge, continueFight }
