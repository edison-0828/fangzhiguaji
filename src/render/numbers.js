import { accent } from './accents.js'
import { placeLabel } from './label-layout.js'
import { C } from '../ui/dom.js'
import { runtime } from '../core/session.js'
import { contact, cutTrail, flecks } from './effects.js'
import { strikeAge, swing, ease, sat, reduceFX } from '../combat/motion.js'
const glyphs = {
  0: '0e11131519110e',
  1: '040c040404040e',
  2: '0e11010204081f',
  3: '1e01010e01011e',
  4: '02060a121f0202',
  5: '1f10101e01011e',
  6: '0e10101e11110e',
  7: '1f010204080808',
  8: '0e11110e11110e',
  9: '0e11110f01010e',
  '!': '04040404040004',
  '+': '0004041f040400',
  '-': '0000001f000000',
}
const labels = new Map()
function bitmap(text, tone) {
  const key = text + tone
  if (labels.has(key)) return labels.get(key)
  const b = document.createElement('canvas')
  b.width = text.length * 14 + 2
  b.height = 22
  let ctx = b.getContext('2d'),
    pixels = []
  for (let i = 0; i < text.length; i++)
    for (let y = 0; y < 7; y++) {
      let row = parseInt(glyphs[text[i]].slice(y * 2, y * 2 + 2), 16)
      for (let j = 0; j < 5; j++) if (row & (16 >> j)) pixels.push([i * 14 + j * 2 + 2, 2 + y * 2])
    }
  ctx.fillStyle = '#180f23'
  for (let [x, y] of pixels) ctx.fillRect(x - 1, y - 1, 4, 5)
  for (let [x, y] of pixels) {
    ctx.fillStyle =
      y === 2 ? '#fffce7' : text.endsWith('!') ? (y <= 8 ? '#ffea64' : '#ff9c25') : tone
    ctx.fillRect(x, y, 2, 2)
  }
  if (labels.size >= 96) labels.clear()
  labels.set(key, b)
  return b
}
function drawHits() {
  let a = strikeAge()
  if (a < 0.25 && swing.mode !== 3) cutTrail(a)
  for (let f of runtime.fx) {
    let age = runtime.t - f.t
    if (f.impact || f.guard) accent(f, age)
    if (f.impact) {
      contact(f, age / 0.22)
      if (!reduceFX.matches)
        flecks(f.x, f.y, age / 0.3, f.crit ? 12 : f.kind === 'other' ? 2 : 4, f.c)
    }
    if (f.received && !reduceFX.matches)
      flecks(f.x + 24, 265, age / 0.34, f.big ? 18 : 10, f.guard ? '#77ccff' : '#ff8c62')
  }
}
const anchors = new WeakMap()
function drawFeedback(bars) {
  const reserved = bars.map(({ x, y }) => ({ x: x - 27, y: y - 1, width: 54, height: 9 }))
  const labelsToDraw = []
  // Keep the initial anchor through the fade, even after earlier hits expire.
  for (const f of runtime.fx) {
    if (f.v == null) continue
    let box = anchors.get(f)
    if (!box) {
      const text = String(f.v),
        digits = /^[0-9!+-]+$/.test(text)
      const image = digits ? bitmap(text, f.c) : null
      const scale = f.crit ? 1.48 : text.startsWith('+') ? 1 : 1.14
      const w = image ? Math.min(105, Math.round(image.width * scale)) : 66
      const h = image ? Math.round(image.height * scale) : 22
      const lift = reduceFX.matches ? 0 : 7
      const spot = placeLabel(f, w, h + lift, reserved, runtime.e.b)
      if (!spot) continue
      box = { ...spot, image, text, h, lift }
      anchors.set(f, box)
    }
    reserved.push(box)
    labelsToDraw.push([f, box])
  }
  for (const [f, box] of labelsToDraw) {
    const u = sat((runtime.t - f.t) / 0.86)
    const { image, text, h, lift, width } = box
    const x = Math.round(box.x + width / 2)
    const y = Math.round(box.y + h + lift * (1 - ease(u)))
    C.save()
    C.globalAlpha = sat((1 - u) * 3.8)
    if (image) {
      const scale = reduceFX.matches ? 1 : 0.88 + 0.12 * ease(u / 0.1)
      const w = Math.round(width * scale),
        height = Math.round(h * scale)
      C.drawImage(image, Math.round(x - w / 2), y - height, w, height)
    } else {
      C.font = '900 16px sans-serif'
      C.lineWidth = 4
      C.strokeStyle = '#101328'
      C.fillStyle = f.c
      C.textAlign = 'center'
      const shift = text === '格挡' ? 8 : 0
      C.strokeText(text, x + shift, y - 3)
      C.fillText(text, x + shift, y - 3)
      if (shift) {
        C.fillStyle = '#8beaff'
        C.beginPath()
        C.moveTo(x - 28, y - 18)
        C.lineTo(x - 13, y - 18)
        C.lineTo(x - 15, y - 9)
        C.lineTo(x - 21, y - 3)
        C.lineTo(x - 27, y - 9)
        C.fill()
        C.strokeStyle = '#21448e'
        C.lineWidth = 2
        C.stroke()
      }
    }
    C.restore()
  }
}
export { drawFeedback, drawHits }
