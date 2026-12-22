import { hud } from './hud.js'
import { draw } from '../render/battle.js'
import { showMap } from '../world/map.js'
import { enterTown } from '../camp/view.js'
import { openSkills } from '../skills/view.js'
import { enterBag } from '../equipment/bag.js'
import { nav, viewRole } from '../character/panel.js'
import { $, D } from './dom.js'
import { runtime, encounter, rewards } from '../core/session.js'
import { settingsPage, openSheet } from './dialog.js'
import { result } from '../combat/encounter.js'
function panel(i) {
  if (result) return
  if (i === 5) return settingsPage()
  if (i !== runtime.page) {
    $('#toast').textContent = ''
    $('#tip').hidden = true
    encounter.held = false
    D.close()
  }
  runtime.page = i
  nav(i)
  $('article').dataset.page = i
  if (i === 0) return viewRole()
  if (i === 1) return enterBag()
  if (i === 3) return openSkills()
  if (i === 4) return enterTown()
  if (i === 9) return showMap()
  if (i === 6)
    return openSheet(
      '离线收获',
      rewards.offline + '<button class=gold onclick="claim()">领取全部收益</button>',
    )
  D.close()
  draw()
  hud()
}
export { panel }
