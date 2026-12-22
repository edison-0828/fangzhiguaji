import { rollTraits, setInfo, traitText, tierBonus, setAmount } from './traits.js'
import { D } from '../ui/dom.js'
import { runtime } from '../core/session.js'
import { toast } from '../ui/feedback.js'
import { repaint } from './bag.js'
import { assess } from './rating.js'
import { premium } from './traits.js'
import { s } from '../core/save.js'
import { eq, rank, tiles, grades } from './catalog.js'
import { baseId, valueOfOre } from './state.js'
function restoreCopy(j) {
  let b = baseId(j)
  eq[j] = eq[b]
  rank[j] = rank[b]
  tiles[j] = tiles[b]
}

export function traits(j) {
  const old = s.mods[j]
  return s.copies[j]?.traits ?? (old ? [old] : [])
}
export const setOf = (j) => s.copies[j]?.set
export const equippedBase = (id) => s.gear.some((j) => baseId(j) === id)
export const pieces = (id) => setAmount(s.gear, s.copies, id)
function bonus(i) {
  let sum = s.socket === 2 && i === 0 ? 15 : s.socket === 5 && i === 1 ? 150 : 0
  const counts = [0, 0, 0, 0, 0, 0, 0]
  for (const j of s.gear) {
    for (const [k, v] of traits(j)) if (k === i) sum += v
    const set = setOf(j)
    if (set && ++counts[set] === 2) sum += tierBonus(i, 2, set)
  }
  return sum
}
export const isPrime = (j) => premium(rank[j], s.copies[j]?.traits ?? [])
function modText(j) {
  const list = traits(j),
    set = setInfo(setOf(j))
  if (!list.length) return '无附加词缀'
  return (
    (isPrime(j) ? '★ ' : '') +
    (set ? set.set + '套 · ' : '') +
    traitText(list[0]) +
    (list.length > 1 ? ' 等' + list.length + '条' : '')
  )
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
  return assess(j).delta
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
function drop(id, target = s.focusSet) {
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
  const set = q >= 2 ? (setInfo(target)?.id ?? 1 + Math.floor(Math.random() * 6)) : 0
  s.copies[j] = { base: id, set, traits: rollTraits(q) }
  restoreCopy(j)
  s.bag.push(j)
  s.unread.push(j)
  s.drops.unshift(
    (isPrime(j) ? '★ 极品 · ' : '') + name + (set ? ' · ' + setInfo(set).set + '套' : ''),
  )
  s.drops.length = Math.min(12, s.drops.length)
  if (runtime.page === 2 && !D.open) toast(grades[q] + '掉落 · ' + s.drops[0])
  repaint()
  return name + ' · ' + modText(j)
}
export { slotsUsed, supply, bonus, difference, modText, drop, restoreCopy }
