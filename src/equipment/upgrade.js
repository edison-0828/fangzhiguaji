import { eq } from './catalog.js'
import { change } from '../character/panel.js'
import { panel } from '../ui/pages.js'
import { toast, beep } from '../ui/feedback.js'
import { s } from '../core/save.js'
function cost() {
  return 500 + s.forge * 280
}
function upgrade(i) {
  if (i) {
    if (s.gems < 10) return toast('晶石不足')
    s.gems -= 10
    s.camp++
  } else {
    if (s.gold < cost()) return toast('金币不足')
    s.gold -= cost()
    s.forge++
  }
  panel(4)
  beep(880)
}
function equip(k, j) {
  change(() => {
    if (k < 0) s.mode = j
    else if (s.bag.includes(j) && eq[j][1] === k) {
      s.gear[k] = j
      s.unread = s.unread.filter((v) => v !== j)
    }
  })
}
export { cost, equip }
