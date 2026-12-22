import { windingUp, covered } from '../combat/timing.js'
import { plan, delay, currentBuild } from '../skills/model.js'
import { bossStatus } from '../world/monsters.js'
import { refreshMapProgress } from '../world/map.js'
import { lord, regions, area, code, bossReady, cleared, road } from '../world/model.js'
import { compact } from './format.js'
import { max, need } from '../character/stats.js'
import { names, modes, coin, gem } from './navigation.js'
import { updateChest, incomeHtml } from './sheets.js'
import { s } from '../core/save.js'
import { $, D } from './dom.js'
import { home, targets } from '../camp/model.js'
import { points, sub } from '../character/panel.js'
import { refreshTown } from '../camp/view.js'
import { runtime, encounter } from '../core/session.js'
import { result } from '../combat/encounter.js'
import { wardrobe } from '../character/wardrobe.js'
let lastBadges = -1
function updateBadges() {
  const tick = Math.floor(Date.now() / 1000)
  if (lastBadges === tick) return
  lastBadges = tick
  const camp = home.ore >= 1 || home.jobs.some((count, i) => count >= targets[i] && !home.paid[i])
  const notices = [
    points() ? '有未分配天赋点' : '',
    s.unread.length ? '有新装备' : '',
    road.vault.length ? '有首领装备待补领' : s.xp + s.ex >= need() ? '领取可升级' : '',
    s.book.lv.slice(0, 8).some((lv, i) => lv >= 3 && !plan().paths[i]) ? '有技能可进化' : '',
    camp ? '有矿石或委托奖励可领取' : '',
  ]
  document.querySelectorAll('footer button').forEach((button, i) => {
    if ((button.dataset.notice || '') === notices[i]) return
    button.dataset.notice = notices[i]
    button.setAttribute('aria-label', button.textContent + (notices[i] ? ' · ' + notices[i] : ''))
  })
}
function hud() {
  updateBadges()
  wardrobe.portrait()
  if (result) {
    const note = $('#restNote'),
      rest = result.rest
    if (note && rest.gold && note.dataset.amount !== String(rest.gold)) {
      note.dataset.amount = rest.gold
      note.textContent =
        '已存入宝箱 · 挂机金币 +' + compact(rest.gold) + '　经验 +' + compact(rest.xp)
    }
    return
  }
  if (runtime.page === 9) return refreshMapProgress()
  if (runtime.page === 4) return refreshTown()
  if (runtime.page === 1 || runtime.page === 3) return
  if (runtime.page === 0) {
    if (sub) $('#props button:last-child strong').textContent = s.total
    return
  }
  if (runtime.page === 7 && D.open) updateChest()
  let set = (q, v) => {
    let a = $(q)
    if (a.v !== v) {
      a.innerHTML = v
      a.v = v
    }
  }
  set('#lv', '凛 · Lv.' + s.lv + ' ' + modes[s.mode])
  set('#hp', s.hp + ' / ' + max())
  $('#life').style.width = (s.hp / max()) * 100 + '%'
  $('#expBar').style.width = (s.xp / need()) * 100 + '%'
  set('#wallet', coin + ' ' + compact(s.gold) + '<br>' + gem + ' ' + compact(s.gems))
  $('#atlasButton').hidden = runtime.e.b
  $('#atlasButton').classList.toggle('pendingRelics', road.vault.length > 0)
  let king = $('#king')
  $('#stage').classList.toggle('battle', runtime.e.b)
  set(
    '#stage',
    runtime.e.b
      ? lord() +
          '　' +
          runtime.e.h +
          ' / ' +
          runtime.e.m +
          '　' +
          Math.ceil(60 - encounter.elapsed) +
          's<div id=enemybar><div style="width:' +
          (100 * runtime.e.h) / runtime.e.m +
          '%"></div></div>'
      : regions[area()] +
          '　' +
          code(s.stage) +
          '<div id=track>' +
          '<b class=done></b>'.repeat(cleared() ? 5 : s.count) +
          '<b></b>'.repeat(cleared() ? 0 : 5 - s.count) +
          '<em>♛</em></div>',
  )

  const target = runtime.e,
    build = currentBuild()
  const seconds = (n) => (Math.ceil(n * 10) / 10).toFixed(1) + 's'
  set(
    '#conditions',
    [
      runtime.shield > 0 ? '<span class="shield">护盾 ' + seconds(runtime.shield) + '</span>' : '',
      target.h && target.burn ? '<span class="burn">灼烧 ×' + target.burn + '</span>' : '',
      build?.id === 1 && target.h && target.embers
        ? '<span class="ember">火种 ' + target.embers + '/3</span>'
        : '',
      build?.id === 2 ? '<span class="resolve">战意 ' + encounter.resolve + '/3</span>' : '',
      build?.id === 3 && encounter.slashes
        ? '<span class="wind">连斩 ×' + encounter.slashes + '</span>'
        : '',
      target.h && target.shock ? '<span class="shock">感电 ' + target.shock + '/3</span>' : '',
      target.h && target.frozen > 0
        ? '<span class="freeze">冰冻 ' + seconds(target.frozen) + '</span>'
        : '',
    ].join(''),
  )
  const heavy = windingUp(runtime.e)
  const protectedNow = heavy && covered(runtime.e, runtime.shield)
  const canGuard = heavy && !protectedNow && plan().a.includes(2) && !runtime.cool[2]
  $('#alert').classList.toggle('blocked', protectedNow)
  $('#alert').classList.toggle('danger', heavy && !protectedNow)
  const tip = canGuard
    ? '可用守护'
    : !plan().a.includes(2)
      ? '未带守护'
      : runtime.cool[2] < runtime.e.a
        ? '即将就绪'
        : '守护冷却'
  set('#alert', bossStatus().replace('注意防护', tip))
  document.querySelectorAll('section span').forEach((a, k) => {
    let i = plan().a[k]
    const slot = a.parentNode
    slot.classList.toggle('guardNow', canGuard && i === 2)
    slot.classList.toggle('guardUp', i === 2 && runtime.shield > 0)
    const remaining = (Math.ceil(runtime.cool[i] * 10) / 10).toFixed(1)
    const label = names[i] + (runtime.cool[i] ? ' 剩余 ' + remaining + ' 秒' : ' 已就绪')
    if (slot.getAttribute('aria-label') !== label) slot.setAttribute('aria-label', label)
    a.style.display = runtime.cool[i] ? 'grid' : 'none'
    a.style.background =
      'conic-gradient(#020519bc ' +
      Math.min(1, runtime.cool[i] / (runtime.castDuration[i] || delay(i))) * 360 +
      'deg,transparent 0)'
    if (a.textContent !== remaining + 's') a.textContent = remaining + 's'
    a.parentNode.classList.toggle('ready', !runtime.cool[i])
  })
  $('#auto').classList.toggle('on', s.auto)
  $('#auto').setAttribute('aria-pressed', String(s.auto))
  if (!$('#auto').hasAttribute('aria-label')) $('#auto').setAttribute('aria-label', '自动施法')
  $('#speed').setAttribute('aria-label', '战斗速度 ' + s.speed + ' 倍')
  set('#auto', s.auto ? '自动' : '手动')
  set('#speed', '×' + s.speed)
  $('#boss').classList.toggle('readyBoss', bossReady() && !runtime.e.b)
  $('#boss').classList.toggle('fighting', runtime.e.b)
  const preparing = !runtime.e.b && !bossReady()
  $('#boss').classList.toggle('preparing', preparing)
  $('#boss').style.setProperty('--hunt', s.count * 20 + '%')
  set(
    '#boss',
    runtime.e.b
      ? '退出挑战'
      : preparing
        ? '<span>' + lord() + '</span><small>再击败 ' + (5 - s.count) + ' 只解锁</small>'
        : cleared()
          ? '再战首领　›'
          : '挑战首领　›',
  )
  let host = runtime.e.b ? $('#stage') : $('#boss')
  if (king.parentNode !== host) host.append(king)
  king.hidden = false
  $('#loot').classList.toggle('levelReady', s.xp + s.ex >= need())
  const income = $('#income')
  const key = [Math.floor(s.time), s.bank, s.ex, s.lv, s.xp].join('/')
  if (income.dataset.key !== key) {
    income.dataset.key = key
    set('#income', incomeHtml())
  }
}

export { hud }
