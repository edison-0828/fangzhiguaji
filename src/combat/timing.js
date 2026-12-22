import { attackScale } from '../core/balance.js'
export function incomingDamage(m, stage, zone, armor) {
  // Ramp only follow-up light hits in endless snow. Keep heavies distinct.
  const light = 480 + Math.min(240, 12 * Math.max(0, stage - 15))
  const base = m.b ? (heavyNext(m) ? 930 : m.strikes ? light : 245) : m.k === 3 ? 100 : 54
  return Math.round(
    base * (m.b && zone === 3 && m.h < m.m / 2 ? 1.35 : 1) * attackScale(stage) * (1 - armor / 100),
  )
}
// Freeze postpones an attack without changing its type.
export const warningTime = 1.65
export const heavyNext = (m) => !!m.b && m.strikes % 2 === 1
export const windingUp = (m, seconds = warningTime) => !!m.h && heavyNext(m) && m.a <= seconds
export const covered = (m, shield) => shield > m.a + 0.016
export const guardWindow = 0.65
export function waitForCombo(id, skill, m, hit, slashes, life, shield, safeToWait = true) {
  if (id === 1 && skill === 3)
    return m.burn > 0 && m.embers < 3 && hit < m.fire + (m.burn - 1) * 0.8 && hit <= 0.6
  if (id === 3 && skill === 0) return slashes > 0 && hit <= 0.55
  if (id === 4 && skill === 4) return m.shock > 0 && m.chargedFor > hit && hit <= 0.55
  if (id === 5 && skill === 6)
    return safeToWait && life >= 0.5 && life < 0.8 && m.a <= 0.75 && !covered(m, shield)

  return false
}
