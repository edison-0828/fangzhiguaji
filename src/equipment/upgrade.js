import { assess } from './rating.js'
import { forgeCost } from '../core/balance.js'
import { eq } from './catalog.js'
import { change } from '../character/panel.js'
import { s } from '../core/save.js'
function cost() {
  return forgeCost(s.forge)
}
export function forgeShortfall() {
  const missing = cost() - s.gold
  if (missing <= 0) return ''
  return s.bank >= missing
    ? '领取挂机收益后即可强化'
    : '还差 ' + missing.toLocaleString('en-US') + ' 金币'
}
function equip(k, j) {
  if (k >= 0 && (!s.bag.includes(j) || eq[j][1] !== k || s.gear[k] === j)) return
  const info = k >= 0 ? assess(j) : null
  change(
    () => {
      if (k < 0) {
        s.mode = j
        if (s.book.id === 3) s.book.returnMode = j
      } else {
        s.gear[k] = j
        s.unread = s.unread.filter((v) => v !== j)
      }
    },
    info ? info.warning || info.benefit || '穿戴成功' : '',
  )
}
export { cost, equip }
