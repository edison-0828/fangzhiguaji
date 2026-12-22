import { s } from '../core/save.js'
import { motion, encounter, runtime } from '../core/session.js'
const systemMotion = matchMedia('(prefers-reduced-motion: reduce)')
const reduceFX = {
  get matches() {
    return s.lowFX ?? systemMotion.matches
  },
}
let combo = 0,
  swing = null
const sat = (x) => Math.max(0, Math.min(1, x)),
  ease = (x) => 1 - (1 - sat(x)) ** 3
function resetMotion() {
  swing = null
  motion.settled = false
  motion.shakeAt = encounter.hurt = -10
  combo = 0
}
function beginStrike(m, critical, spell) {
  const mode = spell ? 3 : combo++ % 3
  swing = {
    t: runtime.t,
    x: m.x,
    mode,
    hold: reduceFX.matches ? 0 : (critical ? 0.095 : 0.049) * s.speed,
    critical,
  }
}
function strikeAge() {
  return swing ? Math.max(0, runtime.t - swing.t - swing.hold) : 10
}
// Shared scrolling camera, constant across encounters. All distances use the 400 x 400 stage grid.
export { beginStrike, swing, reduceFX, sat, ease, resetMotion, strikeAge, combo }
