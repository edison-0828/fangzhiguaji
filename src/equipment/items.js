import { D } from '../ui/dom.js'
import { runtime } from '../core/session.js'
import { toast } from '../ui/feedback.js'
import { repaint } from './bag.js'
import { power } from '../character/panel.js'
import { s } from '../core/save.js'
import { eq, rank, tiles, grades } from './catalog.js'
import { baseId, attr, rollUnit, valueOfOre } from './state.js'
function restoreCopy(j) {
  let b = baseId(j)
  eq[j] = eq[b]
  rank[j] = rank[b]
  tiles[j] = tiles[b]
}

function bonus(i) {
  return (
    s.gear.reduce((sum, j) => sum + (s.mods[j]?.[0] === i ? s.mods[j][1] : 0), 0) +
    (s.socket === 2 && i === 0 ? 15 : s.socket === 5 && i === 1 ? 150 : 0)
  )
}
function modText(j) {
  let a = s.mods[j]
  return a
    ? ['锋锐', '坚韧', '精准'][a[0]] + ' · ' + attr[a[0]] + ' +' + a[1] + rollUnit(a[0])
    : '无附加词缀'
}
// Evaluate with the real equipment formulas, including class, gems and the crit cap.
export function previewGear(j, read) {
  const slot = eq[j][1],
    previous = s.gear[slot]
  try {
    s.gear[slot] = j
    return read()
  } finally {
    s.gear[slot] = previous
  }
}
function difference(j) {
  if (s.gear[eq[j][1]] === j) return 0
  return previewGear(j, power) - power()
}
function supply(i) {
  return (
    '<i class=supply style="background-position:' +
    (i % 3) * 50 +
    '% ' +
    Math.floor(i / 3) * 50 +
    '%"></i>'
  )
}
function slotsUsed() {
  return s.bag.length + s.stock.filter((n, i) => n || s.socket === i).length
}
function drop(id) {
  let q = rank[id],
    name = eq[id][0]
  if (q <= s.pickup && (s.stock[0] || slotsUsed() < s.capacity)) {
    let n = valueOfOre(id)
    s.stock[0] += n
    repaint()
    return '已自动分解 · 铁矿石 +' + n
  }
  if (slotsUsed() >= s.capacity) {
    s.bank += 120
    toast('背包已满 · 本次掉落折算 120 金币')
    return '背包已满 · 折算 120 金币'
  }
  let j = 19
  while (s.copies[j]) j++
  s.copies[j] = { base: id }
  restoreCopy(j)
  let a = Math.floor(Math.random() * 3),
    v = (1 + Math.floor(Math.random() * (q + 2))) * [3, 32, 1][a]
  s.mods[j] = [a, v]
  s.bag.push(j)
  s.unread.push(j)
  s.drops.unshift(name)
  s.drops.length = Math.min(12, s.drops.length)
  if (runtime.page === 2 && !D.open) toast(grades[q] + '掉落 · ' + name)
  repaint()
  return name + ' · ' + modText(j)
}
export { slotsUsed, supply, bonus, difference, modText, drop, restoreCopy }
