import { heavyNext, incomingDamage } from './timing.js'
import { accrueRest } from '../core/yield.js'
import { autoCast } from '../skills/cast.js'
import { beginStrike } from './motion.js'
import { trigger, tickStatus } from './effects.js'
import { fighterX } from './impacts.js'
import { armor, speedRate } from '../character/panel.js'
import { area } from '../world/model.js'
import { toast, beep } from '../ui/feedback.js'
import { max, atk, crit } from '../character/stats.js'
import { woods } from '../render/scenery.js'
import { s } from '../core/save.js'
import { campState, runtime, encounter } from '../core/session.js'
import { grove } from '../render/bosses.js'
import { result, finish, spawn, mobs, pop, damage } from './encounter.js'
function step(d) {
  if (result) {
    accrueRest(s, result.rest, d / s.speed)
    grove.after(d)
    return
  }
  campState.townTime += d / s.speed
  runtime.t += d
  woods.tick(d)
  s.time += d
  runtime.cool = runtime.cool.map((v) => Math.max(0, v - d))
  runtime.shield = Math.max(0, runtime.shield - d)
  runtime.fx = runtime.fx.filter((f) => runtime.t - f.t < (f.life || 0.86))
  if (encounter.dead) {
    encounter.dead -= d
    if (encounter.dead <= 0) {
      if (runtime.e.b) finish(false)
      else {
        s.hp = max()
        spawn()
        toast('休整完毕')
      }
    }
    return
  }
  if (runtime.wait) {
    runtime.wait -= d
    if (runtime.wait <= 0) spawn(false, true)
    return
  }
  encounter.elapsed += d
  runtime.hit -= d
  if (runtime.e.b && encounter.elapsed >= 60) {
    encounter.elapsed = 60
    finish(false)
    return
  }
  for (let m of mobs) {
    if (!m.h) continue
    m.age += d
    m.a -= d
    if (m.b && area() === 2 && Math.floor(m.age / 6) > Math.floor((m.age - d) / 6)) {
      let heal = Math.min(m.m - m.h, Math.floor(m.m * 0.04))
      m.h += heal
      encounter.report.enemyHealing += heal
      pop('+' + heal, 206, 178, '#83ff9d')
    }
    if (m.a <= 0) {
      let big = heavyNext(m),
        raw = incomingDamage(m, s.stage, area(), armor()),
        n = runtime.shield ? 0 : Math.min(s.hp, raw)
      m.lastHeavy = big
      m.strikes++
      const before = s.hp
      s.hp -= n
      if (m.b) {
        encounter.report.taken += n
        if (big) {
          encounter.report.heavy++
          encounter.report.heavyTaken += n
          if (runtime.shield) encounter.report.heavyBlocked++
        }
        if (runtime.shield) encounter.report.blocked += raw
      }
      if (n) encounter.hurt = runtime.t
      m.struck = runtime.t
      runtime.fx.push({ guard: !n, received: true, t: runtime.t, x: fighterX(), big })
      pop(n ? '-' + n : '格挡', Math.max(111, fighterX() - 5), 184, n ? '#ff9785' : '#7bdcff')
      m.a = m.b ? 3 : 2.25
      if (s.hp > 0 && before > max() * 0.35 && s.hp <= max() * 0.35) trigger('low', { m })
      trigger(n ? 'hurt' : 'block', { m, amount: raw })
      if (result) return
      if (!s.hp) {
        encounter.cause = big ? '首领重击致命' : '首领普攻致命'
        encounter.dead = 1
        return
      }
    }
    if (m.h) tickStatus(m, d)
  }
  if (runtime.wait || result) return
  if (runtime.hit <= 0) {
    let b = Math.random() * 100 < crit()
    runtime.hit = (runtime.e.b && area() === 4 ? 125 : 100) / speedRate()
    beep(215)
    beginStrike(runtime.e, b, false)
    damage(atk() * (b ? 2 : 1), b ? '#ffdc51' : null, runtime.e, '普攻', b)
  }
  autoCast()
}
export { step }
