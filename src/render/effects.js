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
  for (let j = 0; j < 26; j++) {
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
  let X = fighterX(),
    tip = x - (x > 320 ? 14 : 23),
    z = mode === 1 ? -1 : 1
  let color = critical ? '#ffb21f' : wardrobe.color()
  wardrobe.trace(u)
  C.save()
  C.globalAlpha = 1 - sat(u / 0.25) ** 1.25
  for (let width of [16, 8, 3]) {
    C.strokeStyle = width === 16 ? color + '55' : width === 8 ? color : '#ffffed'
    C.lineWidth = width
    C.beginPath()
    if (mode === 2) {
      C.moveTo(X + 25, 276)
      C.lineTo(tip + 22, 267)
      C.lineTo(X + 76, 267)
    } else {
      C.moveTo(X - 16, 266 - z * 68)
      C.bezierCurveTo(tip + 12, 266 - z * 56, tip + 38, 266 + z * 18, tip - 28, 266 + z * 43)
    }
    C.stroke()
  }
  C.restore()
}
export { flecks, paintFoe, scatter, cutTrail, cameraKick, paintHero }
