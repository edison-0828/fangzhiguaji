import { expandLegacyBag } from './core/balance.js'
import { afterClaim } from './core/yield.js'
import { panel } from './ui/pages.js'
import { frame } from './core/loop.js'
import { hud } from './ui/hud.js'
import { resume, save } from './core/persistence.js'
import { spawn, result } from './combat/encounter.js'
import { monstersReady } from './world/monsters.js'
import { keyArt, atlas } from './render/atlas.js'
import { paintBag } from './equipment/bag.js'
import { dismissSheet } from './ui/dialog.js'
import { cast } from './skills/cast.js'
import { encounter, runtime, dialogs } from './core/session.js'
import { max } from './character/stats.js'
import { restoreCopy, supply } from './equipment/items.js'
import { worn } from './equipment/state.js'
import { s } from './core/save.js'
import { skillBar } from './skills/view.js'
import { skillPic, plan, level, delay, desc, evo, pathText } from './skills/model.js'
import { landmarks, coords, localDay, accrue } from './camp/model.js'
import { tabs, icons, chest, names } from './ui/navigation.js'
import { $, icon, D, sheet } from './ui/dom.js'
import './ui/handlers.js'
// Bind the UI after the models have initialized.
$('#portrait').innerHTML = icon(4, 4, 163, 137, 'min(17cqw,9cqh)')
$('#settings').innerHTML = icon(805, 32, 95, 93, '10cqw')
$('footer').innerHTML = [40, 220, 394, 578, 756]
  .map(
    (x, i) =>
      '<button onclick="panel(' +
      i +
      ')" class="' +
      (i == 2 ? 'sel' : '') +
      '">' +
      icon(x, 1567, 122, 99, 'min(13cqw,6.8cqh)') +
      tabs[i] +
      '</button>',
  )
  .join('')
$('section').innerHTML =
  icons
    .map((v, i) => '<button onclick="cast(' + i + ')">' + v + '<span></span></button>')
    .join('') +
  '<button id=auto class=frame onclick="s.auto=!s.auto">自动</button><button id=speed class=frame onclick="s.speed=3-s.speed"></button>'
$('#tSites').innerHTML = landmarks
  .map(
    (n, j) =>
      '<button class=place id=place' +
      j +
      ' aria-label="' +
      n +
      '" style="left:' +
      coords[j][0] +
      '%;top:' +
      coords[j][1] +
      '%" onclick="visit(' +
      j +
      ')"><span>' +
      n +
      '<i class=star></i><b hidden></b></span></button>',
  )
  .join('')
localDay()
accrue()
$('#sTitle').innerHTML = skillPic(14) + '技能配置'
skillBar()
// Restore dynamic equipment before calculating health or spawning enemies.
if (!s.copies) {
  Object.assign(s, {
    copies: {},
    locks: [],
    mods: {},
    unread: [],
    stock: [12, 3, 1, 2, 1, 1],
    capacity: 30,
    pickup: -1,
    socket: -1,
  })
  if (!s.total && !worn(4)) s.mods[4] = [0, 6]
}
expandLegacyBag(s)
// Reconcile only earned XP. Unclaimed chest rewards remain in the chest.
const earned = afterClaim({ ...s, ex: 0 })
if (earned.lv > s.lv) {
  if (s.hp > 0) s.hp += (earned.lv - s.lv) * 100
  s.lv = earned.lv
  s.xp = earned.xp
}
for (let j of s.bag) restoreCopy(j)
$('#bagname').innerHTML = supply(6) + '冒险背包'
if (!s.hp) s.hp = max()
s.drops ??= []
s.kills ??= 0
s.huntKills ??= s.total
$('#loot').innerHTML = chest + '<div id=income></div>'
document.querySelectorAll('section button').forEach((a, i) => {
  if (i > 3) return
  let timer,
    long = false
  a.oncontextmenu = (ev) => ev.preventDefault()
  a.onpointerdown = (ev) => {
    a.setPointerCapture(ev.pointerId)
    long = false
    encounter.held = true
    timer = setTimeout(() => {
      long = true
      let id = plan().a[i]
      $('#tip').hidden = false
      $('#tip').innerHTML =
        '<strong>' +
        names[id] +
        ' · Lv.' +
        level(id) +
        ' · ' +
        delay(id) +
        ' 秒</strong><br>' +
        desc(id) +
        (evo(id) ? '<br>' + pathText[id][evo(id) - 1] : '')
    }, 410)
  }
  a.onpointercancel = a.onpointerup = () => {
    encounter.held = false
    clearTimeout(timer)
    $('#tip').hidden = true
  }
  a.onclick = () => {
    if (!long) cast(i)
  }
})

$('#shade').onclick = dismissSheet
D.addEventListener('close', () => {
  if (!D.open && runtime.page === 1 && dialogs.bagPending) {
    dialogs.bagPending = false
    paintBag()
  }
})
$('article').dataset.page = 2

if (s.hp === 2100 && s.lv === 28 && s.gear[1] === 1 && s.mode !== 2 && s.total === 0) s.hp = max()
keyArt()
monstersReady()
spawn()
resume()
hud()
sheet.decode().then(() => {
  let c = atlas.getContext('2d')
  c.drawImage(sheet, 0, 0)
  let im = c.getImageData(0, 0, 1254, 1254),
    p = im.data
  for (let i = 0; i < p.length; i += 4)
    if (p[i] > 115 && p[i + 2] > 120 && p[i + 1] < 40 && Math.abs(p[i] - p[i + 2]) < 55)
      p[i + 3] = 0
  c.putImageData(im, 0, 0)
  requestAnimationFrame(frame)
})
setInterval(() => {
  if (!document.hidden) save()
}, 4000)
window.onpagehide = () => {
  if (!document.hidden) save()
}
window.onpageshow = (ev) => {
  if (ev.persisted) resume()
}
document.onvisibilitychange = () => (document.hidden ? save() : resume())
D.oncancel = (ev) => {
  if (result) ev.preventDefault()
}
window.onkeydown = (e) => {
  if (result) return
  if (e.key == 'Escape') {
    if (D.open) dismissSheet()
    else panel(2)
  }
  if (e.key == 'f')
    document.fullscreenElement
      ? document.exitFullscreen()
      : document.documentElement.requestFullscreen()
}
