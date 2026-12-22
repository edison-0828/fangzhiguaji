import { C } from '../ui/dom.js'
import { runtime } from '../core/session.js'
import { cutTrail, flecks } from './effects.js'
import { strikeAge, swing, ease, sat } from '../combat/motion.js'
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
    ctx.fillStyle = y === 2 ? '#fffce7' : tone
    ctx.fillRect(x, y, 2, 2)
  }
  if (labels.size >= 96) labels.clear()
  labels.set(key, b)
  return b
}
function drawFeedback() {
  let a = strikeAge()
  if (a < 0.25 && swing.mode !== 3) cutTrail(a)
  for (let f of runtime.fx) {
    let age = runtime.t - f.t
    if (f.impact) flecks(f.x, f.y, age / 0.3, f.crit ? 23 : 12, f.c)
    if (f.received)
      flecks(f.x + 24, 265, age / 0.34, f.big ? 18 : 10, f.guard ? '#77ccff' : '#ff8c62')
  }
  for (let f of runtime.fx) {
    if (f.v == null) continue
    let text = String(f.v),
      u = (runtime.t - f.t) / 0.86,
      scale = (f.crit ? 1.62 : 1.23) * (1 + (f.crit ? 0.3 : 0.14) * (1 - ease(u / 0.22)))
    let y = Math.round(f.y - (runtime.e.b ? 31 : 47) * u - 8 * ease(u / 0.25))
    if (runtime.e.b) y = Math.max(142, y)
    C.save()
    C.globalAlpha = sat((1 - u) * 2.8)
    if (/^[0-9!+-]+$/.test(text)) {
      const b = bitmap(text, f.c),
        w = Math.min(111, Math.round(b.width * scale)),
        h = Math.round(b.height * scale)
      let x = Math.max(w / 2 + 2, Math.min(398 - w / 2, f.x))
      C.drawImage(b, Math.round(x - w / 2), y - h, w, h)
    } else {
      C.font = '900 16px sans-serif'
      C.lineWidth = 4
      C.strokeStyle = '#101328'
      C.fillStyle = f.c
      C.textAlign = 'center'
      C.strokeText(text, f.x, y)
      C.fillText(text, f.x, y)
      if (text === '格挡') {
        C.fillStyle = '#8beaff'
        C.beginPath()
        C.moveTo(f.x - 33, y - 14)
        C.lineTo(f.x - 20, y - 14)
        C.lineTo(f.x - 21, y - 5)
        C.lineTo(f.x - 27, y)
        C.lineTo(f.x - 33, y - 5)
        C.fill()
        C.strokeStyle = '#21448e'
        C.lineWidth = 2
        C.stroke()
      }
    }
    C.restore()
  }
}

// Two low-resolution planes share a surface. The combat clock drives every effect.
export { drawFeedback }
