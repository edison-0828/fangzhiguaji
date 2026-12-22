import { plan, delay } from '../skills/model.js'
import { bossStatus } from '../world/monsters.js'
import { lord, regions, area, code } from '../world/model.js'
import { compact } from './format.js'
import { max, need } from '../character/stats.js'
import { modes, coin, gem } from './navigation.js'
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
  if (result) return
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

  set('#alert', bossStatus())
  document.querySelectorAll('section span').forEach((a, k) => {
    let i = plan().a[k]
    a.style.display = runtime.cool[i] ? 'grid' : 'none'
    a.style.background =
      'conic-gradient(#020519bc ' +
      Math.min(1, runtime.cool[i] / delay(i)) * 360 +
      'deg,transparent 0)'
    a.textContent = Math.ceil(runtime.cool[i]) + 's'
    a.parentNode.classList.toggle('ready', !runtime.cool[i])
  })
  $('#auto').classList.toggle('on', s.auto)
  set('#auto', s.auto ? '自动' : '手动')
  set('#speed', '×' + s.speed)
  $('#boss').classList.toggle('readyBoss', s.count === 5 && !runtime.e.b)
  $('#boss').classList.toggle('fighting', runtime.e.b)
  set(
    '#boss',
    runtime.e.b ? '退出挑战' : s.count < 5 ? '挑战首领　' + s.count + '/5' : '挑战首领　›',
  )
  let host = runtime.e.b ? $('#stage') : $('#boss')
  if (king.parentNode !== host) host.append(king)
  king.hidden = false
  set('#income', incomeHtml())
}

export { hud }
