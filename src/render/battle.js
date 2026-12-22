import { drawFeedback } from './numbers.js'
import { regionalUnit } from '../world/monsters.js'
import { max } from '../character/stats.js'
import { s } from '../core/save.js'
import { paintMagic } from './spells.js'
import { strikeAge, swing, ease, sat, reduceFX } from '../combat/motion.js'
import { phase, fighterX } from '../combat/impacts.js'
import { grove } from './bosses.js'
import { rects, art, atlas } from './atlas.js'
import { area } from '../world/model.js'
import { woods } from './scenery.js'
import { cameraKick, paintHero, paintFoe, flecks, scatter } from './effects.js'
import { hero, blade, wardrobe } from '../character/wardrobe.js'
import { drawTown } from '../camp/scene.js'
import { motion, runtime, encounter, mapState } from '../core/session.js'
import { result, mobs } from '../combat/encounter.js'
import { C } from '../ui/dom.js'
const combatBars = []
let mobLift = 0
function queueBar(x, y, v, hero) {
  combatBars.push({ x: Math.round(x), y: Math.round(y) - mobLift, v, hero })
}
function drawBars() {
  for (let { x, y, v, hero } of combatBars) {
    C.fillStyle = '#160e26'
    C.fillRect(x - 26, y, 52, 7)
    C.fillStyle = '#ffdb9b'
    C.fillRect(x - 25, y + 1, 50, 5)
    C.fillStyle = '#622338'
    C.fillRect(x - 24, y + 2, 48, 3)
    C.fillStyle = hero ? '#55eeaf' : '#ff5441'
    C.fillRect(x - 24, y + 2, 48 * v, 3)
  }
  combatBars.length = 0
}
function draw() {
  if (result && motion.settled) return
  if (runtime.page === 9) return
  if (runtime.page === 4) return drawTown()
  if (runtime.page === 1 || runtime.page === 3) return
  if (runtime.page === 0) {
    hero()
    return
  }
  C.setTransform(2, 0, 0, 2, 0, 0)
  C.clearRect(0, 0, 400, 400)
  C.imageSmoothingEnabled = false
  cameraKick()
  woods.landscape()
  let dark = (1 - Math.cos(runtime.t * 0.033)) * 0.29,
    rain = area() === 0 && runtime.t % 100 > 72
  C.fillStyle = 'rgba(12,19,87,' + (dark + (rain ? 0.17 : 0)) + ')'
  C.fillRect(0, 0, 400, 400)
  for (let i = 0; i < 38; i++) {
    let x = (i * 73 + 16 * Math.sin(runtime.t * 0.7 + i) + 400) % 400,
      y = (i * 37 + runtime.t * 11) % 374
    C.fillStyle = 'rgba(255,253,136,' + (0.48 + 0.46 * Math.sin(runtime.t * 2 + i)) + ')'
    C.fillRect(x, y, 2, 2)
    if (area()) {
      C.fillStyle = ['', '#85ebff', '#bcabff', '#ffac38', '#f1fcff'][area()]
      C.fillRect(x, area() === 3 ? 374 - y : y, area() === 4 ? 3 : 2, 3)
    } else if (i % 4 == 0) {
      C.fillStyle = i % 8 ? '#ffa538' : '#bde657'
      C.fillRect(x, y, 5, 2)
      C.fillRect(x + 2, y - 2, 4, 2)
    }
    if (rain) {
      C.fillStyle = '#cef1ff99'
      C.fillRect(
        (i * 53 - ((runtime.t * 40) % 400) + 400) % 400,
        (i * 37 + runtime.t * 310) % 400,
        1,
        11,
      )
    }
  }
  function unit(k, x, h, v, barY, pose = -1) {
    let r = rects[k],
      w = (h * r[2]) / r[3],
      y = 322 - (k < 3 ? 0 : Math.round(1.6 * Math.sin(runtime.t * 5 + k)))
    C.fillStyle = '#11132a88'
    C.beginPath()
    C.ellipse(x, 322, w * 0.34, 5, 0, 0, 7)
    C.fill()
    if (pose >= 0)
      art(pose, x, pose == 6 ? 271 : pose == 5 ? 275 : pose == 4 ? 270 : 274, pose == 6 ? 138 : 125)
    else {
      if (k < 3) paintHero(k, r, x, y, w, h)
      else paintFoe(atlas, r, x - w / 2, y - h, w, h)
      blade(k, r, x, y, w, h)
    }
    if (v <= 0 || k == 8) return
    queueBar(x, barY, v, k < 3)
  }
  grove.warning(runtime.e)
  const part = phase(),
    X = fighterX(),
    a = strikeAge(),
    magic = runtime.fx.filter((f) => f.id != null)
  paintMagic(magic, X, false)
  let prep = part === '蓄力',
    run = part === '入场',
    pose =
      part === '倒地'
        ? encounter.dead > 0.55
          ? 5
          : 6
        : part === '受击'
          ? 4
          : run
            ? Math.floor(encounter.elapsed * 12) % 4
            : -1
  let k = prep ? 1 : a < 0.15 ? 2 : a < 0.23 && swing.mode === 1 ? 1 : 0
  const active = magic[magic.length - 1]
  if (active && pose < 0 && runtime.t - active.t < 0.34 && (!swing || swing.t <= active.t)) {
    let age = runtime.t - active.t
    k = [2, age < 0.13 ? 1 : 2, 1, 1, age < 0.18 ? 1 : 2, 1, 2, age < 0.16 ? 1 : 0][active.id]
  }
  if (!wardrobe.fight(k, X, part, a)) unit(k, X, [89, 105, 81][k], s.hp / max(), 187, pose)
  if (a < 0.34 && (swing?.spell == null || [0, 6].includes(swing.spell)))
    flecks(X - 40, 316, a / 0.34, 8, '#ab7546', true)

  for (let m of mobs) {
    if (!m.h && !m.b && runtime.t - m.down > 0.68) continue
    if (grove.actor(m)) continue
    const since = runtime.t - (m.struck ?? -5),
      elapsedHit = runtime.t - m.flash,
      heavy = m.b
    let k = m.k === 3 ? (since < 0.22 ? 5 : m.a < 0.32 ? 4 : 3) : m.k,
      h = heavy ? 144 : k < 6 ? 99 : 54
    let lunge = (heavy ? 49 : k >= 6 ? 46 : 35) * (1 - ease((since - 0.055) / 0.29))
    let approach = woods.live() ? 0 : (heavy ? 70 : 120) * (1 - ease(m.age / 0.42))
    let recoil = (m.kick || 0) * Math.sin(Math.PI * sat(elapsedHit / 0.24)) * (heavy ? 0.45 : 1)
    let x = Math.round(m.x + approach + recoil - lunge + (m.a < 0.27 ? 7 : 0))
    let jump =
      k >= 6 && !heavy
        ? Math.sin(Math.PI * sat((m.age - 0.04) / 0.38)) * 11 +
          Math.sin(Math.PI * sat((since + 0.07) / 0.32)) * 15
        : 0
    if (woods.live()) {
      const flying = area() > 1 && k >= 6
      let out = m.h ? 0 : sat((runtime.t - m.down) / 0.32)
      jump += out * 28
      x += out * 42
      if (m.h && m.age > 0.36) {
        if (flying) jump += 7 * Math.sin(m.age * 5) + 4
        else if (k >= 6) jump += Math.abs(Math.sin(m.age * 6)) * 10
        else {
          jump += Math.abs(Math.sin(m.age * 8)) * 5
          x += Math.round(3 * Math.sin(m.age * 8))
        }
      }
      if (m.h && !flying && !reduceFX.matches && m.age > 0.3) {
        let q = (m.age * (k >= 6 ? 1.91 : 2.55)) % 1
        for (let j = 0; j < 4; j++) {
          C.fillStyle = area() === 4 ? '#e6fbffbd' : j % 2 ? '#cf996b9c' : '#f6dfa891'
          C.fillRect(x + 21 + q * 21 + j * 3, 319 - Math.sin(q * 3.14) * (4 + j), 4, 2)
        }
      }
      if (m.h && since < 0.29)
        x -= Math.round((k >= 6 ? m.x - 175 : area() ? 47 : 24) * (1 - ease(since / 0.29)))
    }
    if (heavy && m.a < 1.45 && m.age > 3) {
      C.fillStyle = '#ff353652'
      C.fillRect(0, 309, 210, 17)
    }
    mobLift = Math.round(jump)
    C.save()
    C.translate(0, -mobLift)
    C.globalAlpha = m.h ? 1 : 1 - sat((runtime.t - m.down) / 0.27)
    motion.flashAlpha = reduceFX.matches ? 0 : 0.77 * (1 - sat(elapsedHit / (0.115 * s.speed)))
    if (area() && mapState.landSheet) regionalUnit(k, x, m.h / m.m)
    else unit(k, x, h, m.h / m.m, 306 - h)
    C.restore()
    motion.flashAlpha = mobLift = 0
    if (!m.h) scatter(m)
  }

  grove.attackFX()
  paintMagic(magic, X, true, pose < 0 ? k : -1)
  drawBars()
  drawFeedback()
  if (result && !grove.active()) motion.settled = true
}

export { queueBar, draw }
