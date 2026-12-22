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
  change(() => {
    if (k < 0) s.mode = j
    else if (s.bag.includes(j) && eq[j][1] === k) {
      s.gear[k] = j
      s.unread = s.unread.filter((v) => v !== j)
    }
  })
}
export { cost, equip }
