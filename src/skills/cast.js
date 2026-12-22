import { beginStrike, swing } from '../combat/motion.js'
import { spellLife } from '../render/spells.js'
import { beep, toast } from '../ui/feedback.js'
import { plan, evo, eff, delay } from './model.js'
import { mobs, result, pop, damage } from '../combat/encounter.js'
import { max, atk } from '../character/stats.js'
import { s } from '../core/save.js'
import { runtime, encounter } from '../core/session.js'
function incomingHeavy() {
  return runtime.e.b && runtime.e.age + runtime.e.a > 4 && runtime.e.a <= 1
}
function autoOK(i) {
  const big = incomingHeavy()
  return (
    !runtime.cool[i] &&
    [
      true,
      s.hp < max() * 0.6,
      mobs.filter((m) => m.h).length >= 2,
      big,
      false,
      big || s.hp < max() * (runtime.e.b ? 0.35 : 0.65),
    ][plan().rules[i]]
  )
}
// Let defensive rules interrupt recovery. Attack skills fit between sword swings.
function autoCast() {
  if (!s.auto || encounter.held || runtime.wait || result || encounter.dead || runtime.e.age < 0.35)
    return
  const p = plan(),
    guard = p.a.indexOf(2)
  if (guard >= 0 && [3, 5].includes(p.rules[2]) && autoOK(2) && incomingHeavy())
    return cast(guard, true)
  if (runtime.hit < 0.23 || (swing && runtime.t - swing.t < 0.32)) return
  const k = p.order.find((k) => autoOK(p.a[k]))
  if (k != null) cast(k, true)
}
function cast(k, automatic = false) {
  let i = plan().a[k]
  if (result) return
  if (runtime.cool[i] > 0 || runtime.wait || encounter.dead || runtime.e.age < 0.35) {
    if (!automatic)
      toast(
        runtime.cool[i] > 0
          ? '冷却剩余 ' + Math.ceil(runtime.cool[i] * 10) / 10 + ' 秒'
          : encounter.dead
            ? '正在休整'
            : '敌人还未进入射程',
      )
    return
  }
  let x = evo(i),
    v = eff(i),
    target = runtime.e
  runtime.cool[i] = delay(i)
  beep([680, 340, 960, 1250, 830, 1070, 190, 270][i])
  let spell = { id: i, path: x, t: runtime.t, targets: [], life: spellLife[i] }
  runtime.fx.push(spell)
  if (i === 2) {
    spell.targets.push({ x: 96, y: 267 })
    runtime.shield = x === 1 ? 4 : 2.8
    let n = Math.min(max() - s.hp, v + (x === 2 ? 350 : 0))
    s.hp += n
    pop(n ? '+' + n : '守护', 56, 143, '#84ffba')
    return
  }
  beginStrike(runtime.e, false, true)
  swing.spell = i
  runtime.hit = Math.max(runtime.hit, 0.23)
  for (let m of mobs) {
    if (!m.h) continue
    if (m !== target && (i === 6 || (i === 0 && x !== 1) || (i === 3 && x !== 2))) continue
    spell.targets.push({ x: m.x, y: m.b ? 238 : m.k === 3 ? 264 : 290, boss: m.b })
    let n = (atk() * v) / 100
    if (i === 1) {
      m.burn = x === 2 ? 8 : 5
      m.fire = 0.8
      if (x === 1) n *= 1.6
    }
    if (i === 3 && x === 1 && m.h < m.m / 2) n *= 2
    if (i === 4) n *= m === target ? (x === 2 ? 1.5 : 1) : x === 1 ? 1 : 0.5
    if (i === 5) {
      m.a += x === 1 ? 1.8 : 0.8
      if (x === 2) n *= 2
    }
    if (i === 6) {
      if (x === 2) n *= 1.6
      let gain = Math.min(max() - s.hp, Math.round(Math.min(n, m.h) * (x === 1 ? 0.75 : 0.35)))
      s.hp += gain
      if (gain) pop('+' + gain, 47, 151, '#91ffb4')
    }
    if (i === 7 && m.h < m.m / 2) n *= x === 1 ? 2.5 : 1.5
    damage(
      Math.round(n),
      ['#9ffaff', '#ff923c', '', '#ffdc51', '#e39aff', '#96eaff', '#ff858b', '#dcaaff'][i],
      m,
      'spell',
    )
  }
}

export { autoCast, cast }
