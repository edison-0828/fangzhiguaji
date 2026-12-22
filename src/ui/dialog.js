import { s } from '../core/save.js'
import { paintBag } from '../equipment/bag.js'
import { panel } from './pages.js'
import { runtime, dialogs } from '../core/session.js'
import { result } from '../combat/encounter.js'
import { D } from './dom.js'
function openSheet(title, body) {
  let y = D.open && D.dataset.title === title ? D.scrollTop : 0
  D.dataset.title = title
  D.innerHTML =
    '<button aria-label="关闭" class=dismiss onclick="dismissSheet()">×</button><h3>' +
    title +
    '</h3>' +
    body
  if (!D.open) D.show()
  D.scrollTop = y
}
function dismissSheet() {
  if (result) return
  D.close()
  if (runtime.page === 6 || runtime.page === 7) panel(2)
  if (runtime.page === 1 && dialogs.bagPending) {
    dialogs.bagPending = false
    paintBag()
  }
}
function settingsPage() {
  openSheet(
    '设置',
    '<div class=row><div>战斗音效<small class=sub>仅在当前设备生效</small></div><button class=frame onclick="s.sound=!s.sound;save();settingsPage()">' +
      (s.sound ? '已开启' : '已关闭') +
      '</button></div><div class=note>进度自动保存在本机浏览器。<br>在冒险页点击宝箱，领取金币和经验。<br>背包满后，首领装备可在世界地图补领。其他掉落折算为金币。</div>',
  )
}
export { openSheet, settingsPage, dismissSheet }
