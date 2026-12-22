import { attackScale } from '../core/balance.js'
import { accrueRest } from '../core/yield.js'
import { autoCast } from '../skills/cast.js'
import { beginStrike } from './motion.js'
import { fireRatio } from '../skills/model.js'
import { fighterX } from './impacts.js'
import { armor, speedRate } from '../character/panel.js'
import { area } from '../world/model.js'
import { toast, beep } from '../ui/feedback.js'
import { max, atk, crit, stat } from '../character/stats.js'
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
      pop('+' + heal, 206, 178, '#83ff9d')
    }
    if (m.a <= 0) {
      let big = m.b && m.age > 4,
        n = runtime.shield
          ? 0
          : Math.round(
              (big ? 850 : m.b ? 245 : m.k == 3 ? 100 : 54) *
                (m.b && area() === 3 && m.h < m.m / 2 ? 1.35 : 1) *
                attackScale(s.stage) *
                (1 - armor() / 100),
            )
      s.hp = Math.max(0, s.hp - n)
      encounter.taken += n
      if (n) encounter.hurt = runtime.t
      m.struck = runtime.t
      runtime.fx.push({ guard: !n, received: true, t: runtime.t, x: fighterX(), big })
      pop(n ? '-' + n : '格挡', Math.max(111, fighterX() - 5), 184, n ? '#ff9785' : '#7bdcff')
      m.a = m.b ? 3 : 2.25
      if (!s.hp) {
        encounter.dead = 1
        return
      }
      if (s.mode == 2) damage(150, '#aaffba', m)
    }
    if (m.burn > 0 && (m.fire -= d) <= 0) {
      m.burn--
      m.fire = 0.8
      damage(Math.round((atk() * fireRatio()) / 100), '#ff9349', m)
    }
  }
  if (runtime.wait || result) return
  if (runtime.hit <= 0) {
    let b = Math.random() * 100 < crit()
    runtime.hit = (runtime.e.b && area() === 4 ? 125 : 100) / speedRate()
    let before = s.hp
    s.hp = Math.min(
      max(),
      s.hp + Math.round((Math.min(runtime.e.h, atk() * (b ? 2 : 1)) * stat(4)) / 100),
    )
    if (s.hp > before) pop('+' + (s.hp - before), 45, 171, '#82ffa0')
    beep(215)
    beginStrike(runtime.e, b, false)
    if (s.mode == 1 && !runtime.e.burn) {
      runtime.e.burn = 3
      runtime.e.fire = 0.8
    }
    damage(atk() * (b ? 2 : 1), b ? '#ffdc51' : null, runtime.e, 'sword')
  }
  autoCast()
}
export { step }
