import { C } from '../ui/dom.js'
import { reduceFX, ease, sat } from '../combat/motion.js'
import { stylesBySource } from '../ui/insignia.js'
const white = '#fffbe5',
  tau = Math.PI * 2
function stroke(color, width, points) {
  C.strokeStyle = color
  C.lineWidth = width
  C.beginPath()
  C.moveTo(points[0], points[1])
  for (let i = 2; i < points.length; i += 2) C.lineTo(points[i], points[i + 1])
  C.stroke()
}
function gem(x, y, w, h, shade) {
  C.fillStyle = shade
  C.beginPath()
  C.moveTo(x, y - h)
  C.lineTo(x + w, y)
  C.lineTo(x, y + h)
  C.lineTo(x - w, y)
  C.fill()
  C.fillStyle = white
  C.beginPath()
  C.moveTo(x, y - h)
  C.lineTo(x + w * 0.6, y)
  C.lineTo(x, y + h * 0.65)
  C.fill()
}
function sweep(x, y, r, shade, width, tilt = 0, flat = 0.4) {
  C.beginPath()
  C.ellipse(x, y, r, r * flat, tilt, 0, tau)
  C.strokeStyle = shade
  C.lineWidth = width
  C.stroke()
}
function blades(u, c, blood) {
  for (let i = 0; i < 3; i++) {
    const p = sat((u - i * 0.105) * 1.6)
    if (!p || p === 1) continue
    C.save()
    C.globalAlpha *= Math.sin(Math.PI * p)
    C.translate((i - 1) * 11, (i - 1) * 9)
    C.rotate(blood ? -0.88 + i * 0.08 : i === 1 ? 0.68 : -0.54 + i * 0.1)
    const end = -45 + ease(p) * 111
    for (const [w, col] of [
      [17, c + '56'],
      [9, c],
      [3, white],
    ]) {
      C.fillStyle = col
      C.beginPath()
      C.moveTo(end - 105 * p, 4)
      C.quadraticCurveTo(end - 42, -19 - w, end, 0)
      C.quadraticCurveTo(end - 42, -18, end - 105 * p, 4)
      C.fill()
    }
    C.restore()
  }
}
function shield(x, y, u, c) {
  C.save()
  C.translate(x, y)
  C.scale(0.72 + ease(u) * 0.24, 0.72 + ease(u) * 0.24)
  const shape = [0, -46, 34, -34, 28, 7, 18, 26, 0, 41, -18, 26, -28, 7, -34, -34, 0, -46]
  stroke(c + '80', 9, shape)
  C.fillStyle = c + '42'
  C.fill()
  stroke(white, 2, shape)
  stroke(c, 4, [-18, -6, 0, -21, 18, -6, 0, 14, -18, -6])
  gem(0, -6, 5, 14, white)
  C.restore()
}
export function accent(f, age) {
  const name = f.source,
    c = stylesBySource[name]?.[0]
  if (!c && !f.guard && !f.crit) return
  const u = age / (f.guard ? 0.34 : f.crit ? 0.24 : 0.49)
  if (u < 0 || u >= 1 || reduceFX.matches) return
  C.save()
  C.translate(f.x, f.guard ? 262 : f.y)
  C.globalAlpha = Math.min(1, (1 - u) * 2.3)
  const r = ease(u) * 66
  if (f.guard) shield(30, 0, u, '#6ae2ff')
  else if (f.crit) {
    C.rotate(-0.35)
    gem(0, 0, 6, 12 + r * 0.56, '#ffad18')
    gem(0, 0, 19 + r * 0.54, 4, '#ffe66c')
  } else if (name === '连斩' || name === '狂袭') {
    blades(u, c, name === '狂袭')
    if (name === '狂袭')
      for (let i = 0; i < 5; i++) {
        const v = sat(u * 1.4 - i * 0.095)
        if (v > 0 && v < 1)
          gem(
            -v * (f.x - f.origin),
            v * (259 - f.y) - (22 + i * 6) * Math.sin(Math.PI * v),
            4,
            6,
            c,
          )
      }
  } else if (name === '落雷') {
    const h = Math.min(160, f.y - 99),
      offset = Math.floor(u * 10) % 2 ? 7 : -7
    for (const dir of [-1, 1]) stroke(c, 2, [0, -48, dir * 24, -62, dir * 22, -76, dir * 51, -87])
    const bolt = [
      23,
      -h,
      offset,
      -h * 0.73,
      12 + offset,
      -h * 0.72,
      -14,
      -h * 0.37,
      7,
      -h * 0.42,
      0,
      0,
    ]
    for (const [color, w] of [
      [c + '53', 20],
      [c, 10],
      [white, 4],
    ])
      stroke(color, w, bolt)
    sweep(0, 6, r, c, 3, 0, 0.22)
  } else if (name === '反击') {
    shield(f.origin - f.x + 30, 258 - f.y, u, c)
    for (let i = 0; i < 3; i++) {
      const x = (f.origin - f.x + 38) * (1 - ease(u)) + 24 - i * 14
      stroke(i === 0 ? white : c, 5 - i, [x - 21, -32, x, 0, x - 21, 32])
    }
  } else if (name === '碎裂') {
    for (let i = 0; i < 12; i++) {
      C.save()
      C.rotate((i * tau) / 12 + 0.16)
      const y = -r * (0.56 + (i % 3) * 0.22)
      gem(0, y, 4 + (i % 4), 9 + (i % 5) * 3, i % 2 ? c : '#4a9bfa')
      C.restore()
    }
    sweep(0, 21, r, white, 2)
  } else if (name === '引爆') {
    sweep(0, 0, r * 0.92, c, 6, 0, 0.95)
    sweep(0, 22, r * 1.2, '#ffd46b', 3)
    for (let i = 0; i < 11; i++) {
      const a = (i * tau) / 11,
        x = r * Math.cos(a) * 0.86,
        y = r * Math.sin(a) * 0.74 - 28 * u
      gem(x, y, 6 + 2 * (i % 3), 11 + 4 * (i % 4), i % 2 ? '#ff4b22' : '#ffae31')
    }
  }
  C.restore()
}
export function victoryBurst(seconds, tone) {
  if (seconds < 0.08 || seconds >= 1.15 || reduceFX.matches) return
  const u = (seconds - 0.08) / 1.07
  C.save()
  C.translate(283, 312)
  C.globalAlpha = Math.min(1, (1 - u) * 3)
  sweep(0, 0, 110 * ease(u), tone, 3, 0, 0.16)
  for (let i = 0; i < 14; i++) {
    const v = sat((u - (i % 4) * 0.05) * 1.45),
      x = (i % 2 ? 1 : -1) * (25 + i * 5) * v
    const y = -24 * (1 - v) - (50 + (i % 5) * 19) * 4 * v * (1 - v)
    gem(x, y, 2 + 3 * Math.abs(Math.sin(v * 10 + i)), 6, i % 3 ? '#ffbe43' : tone)
  }
  if (u > 0.28) {
    const v = (u - 0.28) / 0.72
    C.translate(0, -55 - 58 * ease(v))
    gem(0, 0, 15, 23, tone)
    gem(0, 0, 8, 15, '#ffcc5a')
    for (const sign of [-1, 1])
      stroke('#ffdf7b', 4, [
        sign * 13,
        0,
        sign * 29,
        -9,
        sign * 44,
        -10,
        sign * 27,
        3,
        sign * 16,
        5,
      ])
  }
  C.restore()
}
