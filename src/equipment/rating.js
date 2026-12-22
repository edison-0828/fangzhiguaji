import { s } from '../core/save.js'
import { max, stat, atk, crit } from '../character/stats.js'
import { pass, eff, currentBuild, plan } from '../skills/model.js'
import { eq } from './catalog.js'
import { pieces, equippedBase, previewGear, setOf } from './items.js'
import { gearMultiplier } from './traits.js'

export const armor = () => stat(5) + (pass(10) ? eff(10) : 0) + (s.mode === 2 ? 35 : 0)
export const speedRate = () => 100 + stat(7) + (s.mode === 0 ? 8 : 0)
// Static comparison indices, not simulated DPS. A proc is only a fraction of total damage.
const share = [0, 0.1, 0.12, 0.2, 0.18, 0.11, 0.14]
export function tierRequirement(id, n) {
  if (n === 6 || (n === 4 && (id === 3 || id === 5)))
    return currentBuild()?.id === id ? '' : '需对应流派'
  if (n !== 4) return ''
  const needed = { 1: 1, 2: 2, 4: 4, 6: 5 }[id]
  if ((id === 1 && s.mode === 1) || plan().a.includes(needed)) return ''
  return { 1: '需灼烧', 2: '需守护', 4: '需感电', 6: '需冰冻' }[id]
}
export function rating() {
  const build = currentBuild(),
    id = build?.id,
    count = id ? pieces(id) : 0
  const has = (i) => plan().a.includes(i)
  const link = build ? gearMultiplier(build.source, s.gear, s.copies) : 1
  const burning = s.mode === 1 || has(1)
  const burn = burning ? gearMultiplier('灼烧', s.gear, s.copies) : 1
  const procRate = id === 3 && count >= 4 ? 4 / 3 : 1
  const output = Math.round(
    ((atk() * 9 * (1 + (crit() / 100) * (equippedBase(7) ? 1.3 : 1)) * speedRate()) / 100) *
      (1 +
        (share[id] || 0) * (link * procRate - 1) +
        (burn - 1) * (s.mode === 1 ? 0.25 : 0.08) +
        (has(4) && pieces(4) >= 4 ? 0.025 : 0)) +
      (s.mode === 1 ? 340 : 0),
  )
  const block = has(2)
    ? (equippedBase(14) ? 100 : 0) + (pieces(2) >= 4 ? 120 : 0) + (equippedBase('zone1') ? 100 : 0)
    : 0
  const sustain = (id === 5 && count >= 4 ? atk() * 0.24 : 0) + (has(5) && pieces(6) >= 4 ? 80 : 0)
  const survival = Math.round(
    ((max() + block + sustain) * 0.42) / (1 - armor() / 100) + stat(4) * 45,
  )
  return { output, survival, total: output + survival, build, count, link, burn }
}
export const power = () => rating().total
export function assess(j, before = rating()) {
  const old = s.gear[eq[j][1]],
    after = j === old ? before : previewGear(j, rating)
  const delta = after.total - before.total,
    b = before.build
  const lost = [6, 4, 2].find((n) => before.count >= n && after.count < n)
  const gained = [6, 4, 2].find((n) => before.count < n && after.count >= n)
  const warning = lost
    ? b.set + '套 ' + lost + ' 件失效'
    : after.link < before.link
      ? b.source + '特效失效'
      : after.burn < before.burn
        ? '灼烧加成降低'
        : ''
  const benefit = gained
    ? b.set + '套 ' + gained + ' 件激活'
    : after.link > before.link
      ? b.source + '增强'
      : ''
  const fit =
    warning ||
    benefit ||
    (b ? (setOf(j) === b.id ? '契合' + b.name : '当前 · ' + b.name) : '未激活流派')
  const recommended = delta > 0 && !warning
  return {
    delta,
    warning,
    benefit,
    fit,
    recommended,
    output: after.output - before.output,
    survival: after.survival - before.survival,
    priority: warning ? Math.min(delta, -1) : delta,
  }
}
