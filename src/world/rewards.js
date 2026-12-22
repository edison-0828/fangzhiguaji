import { toast } from '../ui/feedback.js'
import { runtime } from '../core/session.js'
import { paintMap, showDrops } from './map.js'
import { save } from '../core/persistence.js'
import { s } from '../core/save.js'
import { slotsUsed, drop } from '../equipment/items.js'
import { area, road, relics } from './model.js'
function relicDrop() {
  let z = area()
  if (slotsUsed() < s.capacity) return drop('zone' + z)
  road.vaultSets ??= road.vault.map(() => 0)
  road.vaultSets.push(s.focusSet || 1 + Math.floor(Math.random() * 6))
  road.vault.push(z)
  return relics[z][0] + ' · 背包已满，请在世界地图补领'
}
function collectRelics() {
  if (runtime.page !== 9 || !road.vault.length) return
  const n = Math.min(road.vault.length, Math.max(0, s.capacity - slotsUsed()))
  for (const z of road.vault.splice(0, n)) drop('zone' + z, road.vaultSets?.shift() ?? 0)
  if (n) save()
  paintMap()
  showDrops()
  toast(n ? '已补领 ' + n + ' 件专属装备' : '背包已满，请先分解装备或扩容', n ? 'gain' : 'error')
}

export { relicDrop, collectRelics }
