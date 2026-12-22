import { reduceFX } from '../combat/motion.js'
import { visit } from '../camp/view.js'
import { s } from '../core/save.js'
import { paintBag } from '../equipment/bag.js'
import { panel } from './pages.js'
import { runtime, dialogs } from '../core/session.js'
import { result } from '../combat/encounter.js'
import { D } from './dom.js'
function openSheet(title, body) {
  let y = D.open && D.dataset.title === title ? D.scrollTop : 0
  D.dataset.title = title
  D.setAttribute('aria-label', title)
  D.innerHTML =
    '<button aria-label="关闭" class=dismiss onclick="dismissSheet()">×</button><h3>' +
    title +
    '</h3>' +
    body
  if (!D.open) D.show()
  D.scrollTop = y
}
function dismissSheet() {
  if (result || !D.open) return
  if (runtime.page === 4 && D.querySelector('#confirmFire')) return visit(4)
  if (runtime.page === 4 && D.querySelector('#confirmBuy')) return visit(3)
  D.close()
  if (runtime.page === 6 || runtime.page === 7) panel(2)
  if (runtime.page === 1 && dialogs.bagPending) {
    dialogs.bagPending = false
    paintBag()
  }
}
function toggleOption(key) {
  if (key === 'sound') s.sound = !s.sound
  else if (key === 'lowFX') s.lowFX = !reduceFX.matches
  else return
  save()
  settingsPage()
  D.querySelector('[data-option="' + key + '"]').focus({ preventScroll: true })
}
function settingsPage() {
  const option = (
    key,
    name,
    description,
    active,
  ) => `<div class="row optionRow"><div>${name}<small class="sub">${description}</small></div>
    <button class="frame optionSwitch" data-option="${key}" role="switch" aria-label="${name}" aria-checked="${active}" onclick="toggleOption('${key}')">${active ? '开' : '关'}<span></span></button></div>`
  openSheet(
    '设置',
    option('sound', '战斗音效', '攻击、施法与奖励提示音', s.sound) +
      option('lowFX', '减弱特效', '减少粒子、闪光和晃动，战斗画布降至 400 像素', reduceFX.matches) +
      '<div class="settingHelp"><strong>本机存档</strong><p>进度自动保存在当前浏览器。请使用同一地址继续游戏，清除网站数据会丢失存档。</p><strong>奖励领取</strong><p>在冒险页领取宝箱收益。背包满时，首领装备可在世界地图补领，普通掉落折算成金币。</p></div>',
  )
}
export { openSheet, dismissSheet, settingsPage, toggleOption }
