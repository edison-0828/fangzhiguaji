import { wardrobe } from '../character/wardrobe.js'
import { fighterX } from '../combat/impacts.js'
import { area } from '../world/model.js'
import { atlas } from './atlas.js'
import { C } from '../ui/dom.js'
import { reduceFX, ease, swing, sat } from '../combat/motion.js'
import { s } from '../core/save.js'
import { runtime, motion } from '../core/session.js'
function cameraKick() {
  let u = (runtime.t - motion.shakeAt) / s.speed
  if (u < 0.135 && !reduceFX.matches)
    C.translate(
      Math.round(3 * Math.cos(84 * u) * (1 - u / 0.135)),
      Math.round(2 * Math.sin(106 * u) * (1 - u / 0.135)),
    )
}
const mask = document.createElement('canvas'),
  maskCtx = mask.getContext('2d')
mask.width = mask.height = 420
function paintFoe(img, r, x, y, w, h) {
  C.drawImage(img, ...r, x, y, w, h)
  if (motion.flashAlpha <= 0) return
  let W = Math.ceil(w * 2),
    H = Math.ceil(h * 2)
  maskCtx.clearRect(0, 0, W, H)
  maskCtx.imageSmoothingEnabled = false
  maskCtx.drawImage(img, ...r, 0, 0, W, H)
  maskCtx.globalCompositeOperation = 'source-in'
  maskCtx.fillStyle = '#fff9de'
  maskCtx.fillRect(0, 0, W, H)
  maskCtx.globalCompositeOperation = 'source-over'
  C.save()
  C.globalAlpha *= motion.flashAlpha
  C.drawImage(mask, 0, 0, W, H, x, y, w, h)
  C.restore()
}
function paintHero(k, r, x, y, w, h) {
  let X = x - w / 2,
    Y = y - h
  if (k !== 0 || reduceFX.matches) {
    C.drawImage(atlas, ...r, X, Y, w, h)
    return
  }
  // Only the loose end of the cape, above the boots, moves independently.
  let edge = 86,
    cut = 202
  for (let i = 0; i < edge; i += 2) {
    let flap = Math.round(2.5 * Math.sin(runtime.t * 5.4 + i * 0.04) * (1 - i / edge))
    C.drawImage(
      atlas,
      r[0] + i,
      r[1],
      2,
      cut,
      X + (i * w) / r[2],
      Y + flap,
      (2 * w) / r[2],
      (cut * h) / r[3],
    )
  }
  C.drawImage(
    atlas,
    r[0] + edge,
    r[1],
    r[2] - edge,
    cut,
    X + (edge * w) / r[2],
    Y,
    w - (edge * w) / r[2],
    (cut * h) / r[3],
  )
  C.drawImage(
    atlas,
    r[0],
    r[1] + cut,
    r[2],
    r[3] - cut,
    X,
    Y + (cut * h) / r[3],
    w,
    h - (cut * h) / r[3],
  )
}
function flecks(x, y, u, count, color, dust = false) {
  if (u < 0 || u >= 1) return
  C.save()
  C.globalAlpha *= 1 - u * u
  for (let j = 0; j < count; j++) {
    let a = j * 2.4,
      r = (13 + (j % 6) * 8) * ease(u),
      X = x + Math.cos(a) * r,
      Y =
        y +
        (dust ? -Math.abs(Math.sin(a)) * r * 0.45 : Math.sin(a) * r) -
        u * 12 +
        u * u * (dust ? 27 : 32)
    C.fillStyle = j % 3 ? color : dust ? '#f5d6a3' : '#fffde4'
    let d = 2 + (j % 4)
    C.fillRect(Math.round(X), Math.round(Y), d * (dust ? 2 : 1), d)
  }
  C.restore()
}
function scatter(m) {
  let u = (runtime.t - m.down) / 0.65
  if (u < 0 || u >= 1) return
  const palette = [
    ['#86de4b', '#9f522c'],
    ['#e7ae70', '#b07547'],
    ['#c694ff', '#7346bb'],
    ['#e75b27', '#ffa638'],
    ['#aae6ff', '#558bcf'],
  ][area()]
  if (reduceFX.matches) return
  if (m.beam) {
    C.save()
    C.globalAlpha = Math.sin(Math.PI * Math.sqrt(u))
    for (let w of [32, 15, 4]) {
      C.fillStyle = w === 4 ? '#fffde4' : m.beam + (w === 32 ? '44' : 'aa')
      C.fillRect(m.x - w / 2, 145, w, 163)
    }
    flecks(m.x, 280, u, 18, m.beam)
    C.restore()
  }
  C.save()
  C.globalAlpha = 1 - u * u
  if (u < 0.52) {
    C.strokeStyle = palette[0]
    C.lineWidth = 2
    C.globalAlpha = 1 - u / 0.52
    C.beginPath()
    C.ellipse(m.x, 319, 52 * ease(u / 0.52), 9 * ease(u / 0.52), 0, 0, Math.PI * 2)
    C.stroke()
    C.globalAlpha = 1 - u * u
  }
  for (let j = 0; j < 20; j++) {
    let d = Math.ceil((1 - u) * ((j % 6) + 3)),
      x = m.x + Math.sin(j * 3.7) * (17 + u * 47),
      y = 294 - (j % 6) * (m.k === 3 ? 11 : 5) - u * (42 + (j % 7) * 15) + 94 * u * u
    C.fillStyle = j % 5 ? palette[j % 2] : '#ffdb8a'
    C.fillRect(Math.round(x), Math.round(y), d, d)
  }
  C.restore()
}
function cutTrail(u) {
  const { mode, x, critical } = swing
  const start = fighterX(),
    tip = x - (x > 320 ? 14 : 23),
    dir = mode === 1 ? -1 : 1
  const color = critical ? '#ffb21f' : wardrobe.color()
  if (!reduceFX.matches) wardrobe.trace(u)
  const progress = sat(u / 0.25)
  const reach = wardrobe.edge()
  const px = reach ? reach[0] : tip - 10,
    py = reach ? reach[1] : 267
  C.save()
  C.globalAlpha = (reduceFX.matches ? 0.48 : 1) * (1 - progress ** 1.5)
  // Build the blade trail as narrowing ribbons. The bright edge leads the slash.
  for (const [width, hue] of [
    [17, color + '55'],
    [9, color],
    [3, '#fffde7'],
  ]) {
    C.fillStyle = hue
    C.beginPath()
    if (mode === 2) {
      const end = Math.max(px, tip + 16)
      C.moveTo(start + 13, py + 6)
      C.lineTo(px - 16, py - width * 0.5)
      C.lineTo(end + 8, py - 3)
      C.lineTo(px - 13, py + width * 0.5)
    } else {
      let mid = Math.min(tip + 18, Math.max(px, tip - 12))
      let y = 268 + dir * (progress * 11 - 6)
      C.moveTo(start - 9, y - dir * 62)
      C.bezierCurveTo(mid - 9, y - dir * 51, mid + 29, y + dir * 20, tip - 29, y + dir * 48)
      C.bezierCurveTo(
        mid + 29 - width * 1.6,
        y + dir * 14,
        mid - 9 - width,
        y - dir * 47,
        start - 9,
        y - dir * 62,
      )
    }
    C.fill()
  }
  C.restore()
}
function contact(f, u) {
  if (reduceFX.matches || u < 0 || u >= 1) return
  const radius = (f.crit ? 41 : 27) * ease(u * 2)
  C.save()
  C.translate(f.x, f.y)
  C.globalAlpha = 1 - u * u
  for (let i = 0; i < (f.crit ? 9 : 6); i++) {
    const a = i * 2.4 + 0.38
    const len = radius * (1 - (i % 3) * 0.17)
    C.save()
    C.rotate(a)
    C.fillStyle = i % 2 ? '#fffad6' : f.c
    C.beginPath()
    C.moveTo(len * (0.14 + u * 0.6), 0)
    C.lineTo(len * 0.76, -1.6)
    C.lineTo(len + 3, 0)
    C.lineTo(len * 0.76, 1.6)
    C.fill()
    C.restore()
  }
  C.restore()
}

export { contact, flecks, paintFoe, scatter, cutTrail, cameraKick, paintHero }
