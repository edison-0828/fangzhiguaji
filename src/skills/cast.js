import { beginStrike, swing } from '../combat/motion.js'
import { spellLife } from '../render/spells.js'
import { beep, toast } from '../ui/feedback.js'
import { armor } from '../equipment/rating.js'
import { area } from '../world/model.js'
import { incomingDamage, windingUp, covered, guardWindow, waitForCombo } from '../combat/timing.js'
import { plan, evo, eff, delay, currentBuild } from './model.js'
import { mobs, result, pop, damage } from '../combat/encounter.js'
import { heal, trigger } from '../combat/effects.js'
import { names } from './catalog.js'
import { max, atk } from '../character/stats.js'
import { s } from '../core/save.js'
import { runtime, encounter } from '../core/session.js'
function incomingHeavy() {
  return windingUp(runtime.e, guardWindow) && !covered(runtime.e, runtime.shield)
}
function autoOK(i) {
  if (runtime.cool[i]) return false
  const big = incomingHeavy()
  if (i === 2 && runtime.shield > 0 && covered(runtime.e, runtime.shield)) return false
  if (
    i === 2 &&
    plan().rules[2] === 5 &&
    !runtime.e.b &&
    currentBuild()?.id === 2 &&
    runtime.e.a <= guardWindow
  )
    return true
  return [
    true,
    s.hp < max() * 0.6,
    mobs.filter((m) => m.h).length >= 2,
    big,
    false,
    big || s.hp < max() * (runtime.e.b ? 0.35 : 0.65),
  ][plan().rules[i]]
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
  const m = runtime.e,
    id = currentBuild()?.id
  const ready = p.order.filter((k) => autoOK(p.a[k]))
  if (!ready.length) return
  // Respect explicit conditions. Only "on cooldown" skills may wait for their combo.
  const urgent =
    id === 6 && m.frozen
      ? 0
      : id === 5 && s.hp < max() / 2
        ? 6
        : id === 1 && m.embers === 3
          ? 3
          : id === 4 && !m.shock
            ? 4
            : null
  const priority = ready.find((k) => p.a[k] === urgent && p.rules[urgent] === 0)
  if (priority != null) return cast(priority, true)
  const k = ready.find((k) => {
    const skill = p.a[k]
    if (p.rules[skill] !== 0) return true
    if (
      id === 6 &&
      skill === 0 &&
      runtime.cool[5] > 0 &&
      runtime.cool[5] <= 0.55 &&
      p.rules[5] === 0
    )
      return false
    const safeToWait = skill !== 6 || s.hp > incomingDamage(m, s.stage, area(), armor())
    return !waitForCombo(
      id,
      skill,
      m,
      runtime.hit,
      encounter.slashes,
      skill === 6 ? s.hp / max() : 1,
      runtime.shield,
      safeToWait,
    )
  })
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
  runtime.castDuration[i] = runtime.cool[i] = delay(i)
  beep([680, 340, 960, 1250, 830, 1070, 190, 270][i])
  let spell = { id: i, path: x, t: runtime.t, targets: [], life: spellLife[i] }
  runtime.fx.push(spell)
  trigger('cast', { id: i, path: x, targets: mobs })
  if (i === 2) {
    spell.targets.push({ x: 96, y: 267 })
    let n = heal(v + (x === 2 ? 350 : 0))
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
    if (i === 1 && x === 1) n *= 1.6
    if (i === 3 && x === 1 && m.h < m.m / 2) n *= 2
    if (i === 4) n *= m === target ? (x === 2 ? 1.5 : 1) : x === 1 ? 1 : 0.5
    if (i === 5 && x === 2) n *= 2
    if (i === 6 && x === 2) n *= 1.6
    if (i === 7 && m.h < m.m / 2) n *= x === 1 ? 2.5 : 1.5
    const low = s.hp < max() / 2
    damage(
      Math.round(n),
      ['#9ffaff', '#ff923c', '', '#ffdc51', '#e39aff', '#96eaff', '#ff858b', '#dcaaff'][i],
      m,
      names[i],
      false,
      i === 6 ? (x === 1 ? 0.75 : 0.35) : 0,
    )
    if (i === 0 && m.h) trigger('slash', { m })
    if (i === 6 && m.h) trigger('claw', { m, low })
    if (i === 3 && m.h) trigger('verdict', { m })
  }
}

export { autoCast, cast }
