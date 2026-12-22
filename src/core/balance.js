// Tables use the current level (the fee to go from +3 to +4 uses 3).
export function forgeCost(level) {
  const extra = Math.max(0, level - 3)
  return 500 + 280 * level + 140 * extra * Math.min(12, extra)
}
export function oreCost(level) {
  return 8 + Math.min(48, Math.max(0, level - 3) * 3)
}
export function health(stage, boss, secondary) {
  const d = stage - 1
  const base = boss ? 6200 : secondary ? 790 : 1570
  const ramp = Math.min(12, Math.max(0, d - 2))
  return Math.round(base * (1 + 0.18 * d + (boss ? 0.025 : 0.002) * ramp ** 2))
}
export function payout(stage, boss = false) {
  if (boss) return { gold: 600 + 60 * (stage - 1), xp: 600 + 45 * (stage - 1) }
  return { gold: 32 + 6 * stage, xp: 55 + 5 * stage }
}
export function expandLegacyBag(s) {
  if (s.capacityVersion >= 1) return
  // Keep every slot purchased in the old 30-slot bag.
  s.capacity += 90
  s.capacityVersion = 1
}

export function attackScale(stage) {
  return 1 + 0.08 * Math.min(14, stage - 1) + 0.04 * Math.max(0, stage - 15)
}
