import { requiredXp } from '../core/yield.js'
import { pass, eff } from '../skills/model.js'
import { home } from '../camp/model.js'
import { bonus } from '../equipment/items.js'
import { s } from '../core/save.js'
import { eq } from '../equipment/catalog.js'
const stat = (i) =>
    eq[s.gear[i]][2] + (i === 7 ? bonus(3) : i === 4 ? bonus(4) : i === 5 ? bonus(5) : 0),
  max = () =>
    2000 +
    bonus(1) +
    (s.lv - 28) * 100 +
    stat(1) +
    stat(3) +
    s.talent[1] * 80 +
    (s.mode == 2 ? 750 : 0),
  atk = () =>
    144 +
    (home.buddy === 2 ? 25 : 0) +
    (pass(8) ? eff(8) : 0) +
    bonus(0) +
    stat(0) +
    stat(6) +
    s.talent[0] * 8 +
    s.forge * 24 +
    (s.lv - 28) * 10,
  crit = () =>
    Math.min(
      85,
      10 +
        (home.buddy === 0 ? 5 : 0) +
        (pass(13) ? eff(13) : 0) +
        bonus(2) +
        stat(2) +
        (s.mode == 0 ? 20 : 0) +
        s.talent[2],
    ),
  need = () => requiredXp(s.lv)
export { atk, max, stat, crit, need }
