import { plan, delay } from '../skills/model.js'
import { bossStatus } from '../world/monsters.js'
import { lord, regions, area, code } from '../world/model.js'
import { compact } from './format.js'
import { max, need } from '../character/stats.js'
import { names, modes, coin, gem } from './navigation.js'
import { updateChest, incomeHtml } from './sheets.js'
import { s } from '../core/save.js'
import { $, D } from './dom.js'
import { sub } from '../character/panel.js'
import { refreshTown } from '../camp/view.js'
import { runtime, encounter } from '../core/session.js'
import { result } from '../combat/encounter.js'
import { wardrobe } from '../character/wardrobe.js'
function hud() {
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
  if (runtime.page === 9) return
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
          '<b class=done></b>'.repeat(s.count) +
          '<b></b>'.repeat(5 - s.count) +
          '<em>♛</em></div>',
  )

  const heavy = runtime.e.b && runtime.e.age + runtime.e.a > 4 && runtime.e.a <= 1.45
  const protectedNow = heavy && runtime.shield >= runtime.e.a
  const canGuard = heavy && !protectedNow && plan().a.includes(2) && !runtime.cool[2]
  $('#alert').classList.toggle('blocked', protectedNow)
  $('#alert').classList.toggle('danger', heavy && !protectedNow)
  set('#alert', canGuard ? bossStatus().replace('注意防护', '可用守护') : bossStatus())
  document.querySelectorAll('section span').forEach((a, k) => {
    let i = plan().a[k]
    const slot = a.parentNode
    slot.classList.toggle('guardNow', canGuard && i === 2)
    slot.classList.toggle('guardUp', i === 2 && runtime.shield > 0)
    slot.setAttribute('aria-label', names[i] + (runtime.cool[i] ? ' 冷却中' : ' 可施放'))
    a.style.display = runtime.cool[i] ? 'grid' : 'none'
    a.style.background =
      'conic-gradient(#020519bc ' +
      Math.min(1, runtime.cool[i] / delay(i)) * 360 +
      'deg,transparent 0)'
    a.textContent =
      (runtime.cool[i] < 1
        ? (Math.ceil(runtime.cool[i] * 10) / 10).toFixed(1)
        : Math.ceil(runtime.cool[i])) + 's'
    a.parentNode.classList.toggle('ready', !runtime.cool[i])
  })
  $('#auto').classList.toggle('on', s.auto)
  $('#auto').setAttribute('aria-pressed', String(s.auto))
  $('#auto').setAttribute('aria-label', '自动施法')
  $('#speed').setAttribute('aria-label', '战斗速度 ' + s.speed + ' 倍')
  set('#auto', s.auto ? '自动' : '手动')
  set('#speed', '×' + s.speed)
  $('#boss').classList.toggle('readyBoss', s.count === 5 && !runtime.e.b)
  $('#boss').classList.toggle('fighting', runtime.e.b)
  const preparing = !runtime.e.b && s.count < 5
  $('#boss').classList.toggle('preparing', preparing)
  $('#boss').style.setProperty('--hunt', s.count * 20 + '%')
  set(
    '#boss',
    runtime.e.b
      ? '退出挑战'
      : preparing
        ? '<span>' + lord() + '</span><small>再击败 ' + (5 - s.count) + ' 只解锁</small>'
        : '挑战首领　›',
  )
  let host = runtime.e.b ? $('#stage') : $('#boss')
  if (king.parentNode !== host) host.append(king)
  king.hidden = false
  $('#loot').classList.toggle('levelReady', s.xp + s.ex >= need())
  set('#income', incomeHtml())
}

export { hud }
