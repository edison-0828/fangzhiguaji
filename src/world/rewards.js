import { toast } from '../ui/feedback.js'
import { paintMap } from './map.js'
import { save } from '../core/persistence.js'
import { s } from '../core/save.js'
import { slotsUsed, drop } from '../equipment/items.js'
import { area, road, relics } from './model.js'
function relicDrop() {
  let z = area()
  if (slotsUsed() < s.capacity) return drop('zone' + z)
  road.vault.push(z)
  return relics[z][0] + ' · 背包已满，请在世界地图补领'
}
function collectRelics() {
  if (!road.vault.length) return
  let n = 0
  while (road.vault.length && slotsUsed() < s.capacity) {
    drop('zone' + road.vault.shift())
    n++
  }
  save()
  paintMap()
  toast(n ? '已补领 ' + n + ' 件专属装备' : '背包已满，请先分解装备或扩容')
}

export { relicDrop, collectRelics }
