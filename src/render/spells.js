import { C } from '../ui/dom.js'
import { wardrobe } from '../character/wardrobe.js'
import { runtime } from '../core/session.js'
import { ease, sat, reduceFX } from '../combat/motion.js'
const spellLife = [0.58, 0.94, 0.91, 0.79, 0.65, 0.9, 0.66, 0.94]
const paintMagic = (() => {
  const plane = document.createElement('canvas'),
    g = plane.getContext('2d'),
    tau = Math.PI * 2
  plane.width = plane.height = 280
  const palettes = [
    ['#0656bd', '#10cfff', '#94ffff'],
    ['#b71f18', '#ff7315', '#ffdb57'],
    ['#008858', '#38ef83', '#c0ff8b'],
    ['#d1690f', '#ffbf29', '#fff0a2'],
    ['#6128db', '#ac67ff', '#efd4ff'],
    ['#1168be', '#41deff', '#bafaff'],
    ['#9e0935', '#ff2355', '#ffaf90'],
    ['#4520af', '#9957ff', '#fd9aff'],
  ]
  const white = '#fffdeb',
    sin = Math.sin,
    cos = Math.cos
  function poly(color, ...p) {
    g.fillStyle = color
    g.beginPath()
    g.moveTo(p[0], p[1])
    for (let j = 2; j < p.length; j += 2) g.lineTo(p[j], p[j + 1])
    g.closePath()
    g.fill()
  }
  function line(color, w, ...p) {
    g.strokeStyle = color
    g.lineWidth = w
    g.beginPath()
    g.moveTo(p[0], p[1])
    for (let j = 2; j < p.length; j += 2) g.lineTo(p[j], p[j + 1])
    g.stroke()
  }
  function glow(x, y, r, c) {
    const a = g.createRadialGradient(x, y, 0, x, y, r)
    a.addColorStop(0, c + 'bd')
    a.addColorStop(0.48, c + '51')
    a.addColorStop(1, c + '00')
    g.fillStyle = a
    g.fillRect(x - r, y - r, r * 2, r * 2)
  }
  function ring(x, y, w, h, c, l = 2, r = 0, a = 0, b = tau) {
    g.beginPath()
    g.ellipse(x, y, w, h, r, a, b)
    g.strokeStyle = c
    g.lineWidth = l
    g.stroke()
  }
  function star(x, y, r, c) {
    poly(
      c,
      x - r,
      y,
      x - r * 0.2,
      y - r * 0.24,
      x,
      y - r * 1.35,
      x + r * 0.2,
      y - r * 0.24,
      x + r,
      y,
      x + r * 0.2,
      y + r * 0.24,
      x,
      y + r * 1.35,
      x - r * 0.2,
      y + r * 0.24,
    )
    if (r > 5) ((g.fillStyle = white), g.fillRect(x - 1.5, y - 1.5, 3, 3))
  }
  function rune(x, y, r, p, u, n = 8) {
    ring(x, y, r, r * 0.22, p[0] + 'bf', 4)
    ring(x, y, r, r * 0.22, p[2])
    ring(x, y, r * 0.8, r * 0.17, p[1], 1.5)
    for (let j = 0; j < n; j++) {
      let a = (j * tau) / n + u
      star(x + r * cos(a), y + r * 0.22 * sin(a), j % 2 ? 2.7 : 4.3, p[2])
    }
  }
  function spark(x, y, p, u, n, w, h) {
    for (let j = 0; j < n; j++) {
      let v = (u + j * 0.618) % 1,
        a = j * 2.4
      let X = x + cos(a) * w * (0.5 + v * 0.55),
        Y = y - v * h + sin(a) * 9
      if (j % 4 === 0) star(X, Y, 5 * sin(Math.PI * v), p[2])
      else {
        g.fillStyle = p[(j % 2) + 1]
        g.fillRect(X, Y, 2 + (j % 2), 2 + (j % 4))
      }
    }
  }
  function bolt(x, y, X, Y, seed, p, w) {
    let pts = [x, y],
      l = Math.hypot(X - x, Y - y) || 1
    for (let i = 1; i < 10; i++) {
      let v = i / 10,
        r = sin(i * 9.7 + seed) * sin(v * Math.PI) * Math.min(20, l * 0.18)
      pts.push(x + v * (X - x) - (r * (Y - y)) / l, y + v * (Y - y) + (r * (X - x)) / l)
    }
    pts.push(X, Y)
    line(p[0] + '88', w * 3.8, ...pts)
    line(p[1], w * 1.9, ...pts)
    line(white, w * 0.68, ...pts)
  }
  function shard(x, y, len, angle, p) {
    g.save()
    g.translate(x, y)
    g.rotate(angle)
    let w = len * 0.16
    poly(p[0], 0, 0, -w, -len * 0.72, 0, -len, w, -len * 0.72)
    poly(p[1], 0, 0, 0, -len, w, -len * 0.72)
    poly(p[2], 0, 0, -w * 0.85, -len * 0.72, 0, -len * 0.95)
    line(white, 1.5, 0, 0, 0, -len * 0.85)
    g.restore()
  }
  function wind(x, y, u, p, front) {
    g.save()
    g.translate(x - 46 + u * 108, y)
    if (front) g.globalAlpha *= 0.81
    g.scale(0.95, 0.85)
    g.rotate(-0.48 + u * 0.55)
    for (let j = 0; j < 3; j++) {
      if (!front && j === 2) continue
      let r = 71 - j * 13
      g.beginPath()
      g.moveTo(-66, -r)
      g.bezierCurveTo(64, -r, 87, r * 0.57, -32, r)
      g.bezierCurveTo(front ? 72 : 43, r * 0.46, front ? 48 : 34, -r * 0.8, -66, -r)
      g.fillStyle = [p[0], p[1], white][j]
      g.fill()
    }
    for (let i = 0; i < 8; i++) {
      if (front && i !== 0 && i !== 7) continue
      let Y = i * 12 - 44,
        X = 22 - 70 * ((u * 2 + i * 0.37) % 1)
      poly(i % 2 ? p[2] : p[1], X, Y, X - 72, Y - 16, X - 10, Y - 6)
    }
    g.restore()
  }
  function flame(x, y, u, p, front) {
    for (let j = 0; j < 13; j++) {
      if (front !== (j % 4 === 0)) continue
      let v = (j * 0.43 + u * 1.65) % 1,
        a = 1.7 + j * 3.1 + v * 8
      let X = x + cos(a) * (19 + v * 40),
        Y = y - 104 * v,
        L = (13 + (j % 3) * 9) * (1 - v * 0.35)
      poly(
        j % 2 ? p[1] : p[0],
        X - 7,
        Y,
        X - 3,
        Y - L * 0.63,
        X + 9,
        Y - L,
        X + 6,
        Y - L * 0.28,
        X + 8,
        Y,
        X,
        Y + 6,
      )
      poly(p[2], X - 4, Y, X + 3, Y - L * 0.55, X + 3, Y, X, Y + 4)
    }
    for (let j = 0; j < 4; j++) {
      if (front !== (j % 2 === 0)) continue
      let v = (u * 1.7 + j / 4) % 1,
        Y = y - v * 104,
        r = 18 + v * 46
      for (let n = 0; n < 3; n++) {
        let a = 0.13 + v * 1.1
        ring(
          x,
          Y,
          r,
          r * 0.25,
          [p[0], p[1], p[2]][n],
          (13 - n * 4) * (1 - v * 0.49),
          -0.25,
          a + n * 0.24,
          3.44 - n * 0.17,
        )
      }
    }
  }
  function ward(X, u, p) {
    rune(X, 316, 64, p, u * 2)
    for (let j = 0; j < 11; j++) {
      let v = (u + j / 11) % 1,
        a = j * 2.4 + v * 4.6,
        x = X + 59 * cos(a),
        y = 315 - 112 * v
      if (j % 3 === 0) {
        line(p[2], 3, x - 5, y, x + 5, y)
        line(p[2], 3, x, y - 5, x, y + 5)
      } else {
        g.save()
        g.translate(x, y)
        g.rotate(a)
        poly(p[1], -8, 0, 1, -5, 9, 0, 2, 4)
        line(p[2], 1.5, -8, 0, 8, 0)
        g.restore()
      }
    }
  }
  function verdict(x, y, p, u) {
    let tip = y + 27 - 48 * (1 - ease(u * 6)),
      h = tip - 85
    for (let j = 0; j < 6; j++) {
      let d = (j % 2 ? 1 : -1) * (15 + Math.floor(j / 2) * 12)
      poly(p[2] + '77', x + d, 96, x + d + 7, 96, x + d * 0.65, tip)
    }
    poly(p[0], x, tip + 3, x - 13, h, x + 13, h)
    poly(p[1], x, tip, x - 10, h, x + 10, h)
    poly(white, x, tip, x - 10, h, x, h)
    line(p[0], 8, x, h, x, h - 33)
    line(p[2], 4, x, h, x, h - 33)
    for (let d of [-1, 1])
      for (let j = 0; j < 3; j++) {
        let w = 45 - j * 9
        poly(
          j === 0 ? p[1] : p[2],
          x,
          h - 6 + j * 4,
          x + d * w,
          h - 20 + j * 10,
          x + d * (w - 7),
          h - 8 + j * 9,
          x,
          h + 6 + j * 4,
        )
      }
    star(x, h, 16, p[0])
    star(x, h, 11, white)
    star(x, h - 34, 7, p[2])
    ring(x, h, 30, 30, p[2], 1.5)
    star(x, tip, 21 * (1 - u) + 6, p[2])
  }
  function claws(x, y, p, u) {
    for (let j = -1; j < 2; j++) {
      let v = sat((u - 0.035 * (j + 1)) * 5),
        X = x + j * 16 + 30 * (1 - v) - u * 12,
        Y = y + j * 6 - 27 * (1 - v) + u * 10
      for (let i = 0; i < 3; i++) {
        g.fillStyle = [p[0], p[1], p[2]][i]
        g.beginPath()
        g.moveTo(X + 41, Y - 58)
        g.quadraticCurveTo(X + 25, Y + 13, X - 54, Y + 47)
        g.quadraticCurveTo(X - 4 + i * 12, Y - 10, X + 41, Y - 58)
        g.fill()
      }
    }
    for (let j = 0; j < 6; j++) {
      let v = sat((u - j * 0.044) * 1.47)
      if (v === 0 || v === 1) continue
      let X = x + (105 - x) * v,
        Y = y - 65 * sin(v * Math.PI) + j * 5
      glow(X, Y, 12, p[1])
      star(X, Y, 5, p[2])
    }
  }
  function voidRift(x, y, u, p, front) {
    g.save()
    g.translate(x, y)
    g.rotate(-0.44)
    if (!front) {
      glow(0, 0, 98, p[0])
      g.fillStyle = '#0c042b'
      g.beginPath()
      g.arc(0, 0, 38, 0, tau)
      g.fill()
      ring(0, 0, 40, 40, p[1], 5)
      ring(0, 0, 37, 37, p[2], 2)
    }
    for (let j = 0; j < 6; j++) {
      let a = u * 6 + j * 1.04
      if (sin(a) > 0 !== front) continue
      for (let i = 0; i < 20; i++) {
        let r = 88 - i * 2.9,
          A = a + i * 0.085
        let X = cos(A) * r,
          Y = sin(A) * r * 0.55
        g.fillStyle = i < 8 ? p[0] : i < 17 ? p[1] : p[2]
        g.fillRect(X, Y, 3 + i * 0.16, 2 + i * 0.12)
      }
    }
    ring(0, 0, 78, 18, p[1], 6, 0, front ? 0 : Math.PI, front ? Math.PI : tau)
    ring(0, 0, 78, 18, p[2], 2, 0, front ? 0 : Math.PI, front ? Math.PI : tau)
    g.restore()
  }
  function effect(f, X, front, count) {
    let u = sat((runtime.t - f.t) / f.life),
      p = palettes[f.id],
      list = f.targets
    if (!list.length) return
    const first = list[0],
      last = list[list.length - 1],
      cx = (first.x + last.x) / 2,
      cy = first.boss ? 239 : 263
    g.save()
    g.globalAlpha *= sat((1 - u) * 3) * (0.55 + 0.45 * ease(u * 7))
    if (!front) {
      if (f.id !== 2 && f.id !== 6)
        rune(X, 318, 29 + 17 * sin(Math.PI * u), p, u * 2, f.path ? 12 : 6)
      if (f.id === 7) voidRift(cx, cy, u, p, false)
      for (let m of list) {
        let x = m.x,
          y = m.y
        glow(x, y, 79, p[1])
        if (f.id === 0) wind(x, y + (m.boss ? 12 : -6), u, p, false)
        if (f.id === 1) flame(x, 313, u, p, false)
        if (f.id === 5)
          for (let h = 0; h < 6; h++) {
            let v = (h * 0.39 + u * 1.9) % 1
            shard(x + (h - 2.5) * 12 + (1 - v) * 38, 143 + v * 161, 25 + (h % 3) * 9, 0.24, p)
          }
        if (f.id === 1 || f.id === 3 || f.id === 5)
          rune(x, 313, 42 + 12 * sin(u * Math.PI), p, -u * 4)
        if (f.id === 3)
          for (let j = 0; j < 7; j++)
            poly(p[2] + '7d', x - 22 + j * 7, 302, x - 48 + j * 16, 80, x - 41 + j * 16, 80)
      }
    } else {
      if (f.id === 2) ward(X, u, p)
      if (f.id === 7) voidRift(cx, cy, u, p, true)
      let seed = Math.floor(u * 11)
      for (let j = 0; j < list.length; j++) {
        let { x, y } = list[j]
        if (f.id === 0) wind(x, y + (list[j].boss ? 12 : -6), u, p, true)
        if (f.id === 1) flame(x, 313, u, p, true)
        if (f.id === 3) verdict(x, y, p, u)
        if (f.id === 4) {
          let prev = list[j - 1]
          if (j === 0) {
            bolt(x + 15, 91, x, y, seed, p, 5)
            bolt(x + 4, 155, x - 43, 230, seed + 1, p, 2)
            bolt(x - 2, 186, x + 41, 236, seed + 4, p, 2)
          } else bolt(prev.x, prev.y, x, y, seed + 3, p, f.path === 1 ? 6 : 4)
          star(x, y, 20 + sin(u * 40) * 6, p[2])
        }
        if (f.id === 5) {
          for (let h = -2; h <= 2; h++)
            shard(x + 12 * h, 316, (54 - Math.abs(h) * 10) * ease(u * 4), h * 0.26, p)
        }

        if (f.id === 6) claws(x, y, p, u)
        spark(x, y + 30, p, u, reduceFX.matches ? 0 : count > 1 ? 6 : f.path ? 17 : 10, 52, 80)
      }
    }
    g.restore()
  }
  return (events, X, front, pose = -1) => {
    if (!events.length && !runtime.shield) return
    g.setTransform(0.7, 0, 0, 0.7, 0, 0)
    g.clearRect(0, 0, 400, 400)
    g.lineJoin = 'bevel'
    g.globalAlpha = reduceFX.matches ? 0.55 : 1
    if (runtime.shield) {
      let r = 58 + Math.round(1.4 * sin(runtime.t * 6))
      if (!front) glow(X, 269, 75, '#28cd7e')
      else {
        ring(X, 268, r, r, '#087267ac', 4)
        ring(X, 268, r, r, '#a9ffd9', 2)
        for (let i = 0; i < 5; i++) {
          let a = runtime.t * 1.2 + (i * tau) / 5
          ring(X, 268, r + 3, r + 3, '#50ff96', 3, 0, a, a + 0.42)
          star(X + r * cos(a), 268 + r * sin(a), 5, '#ccff9d')
        }
      }
    }
    const current = events[events.length - 1]
    for (let f of events) {
      g.save()
      if (current !== f) g.globalAlpha *= front ? (events.length > 2 ? 0.24 : 0.38) : 0.63
      if (front && f.id !== 2) g.globalAlpha *= f.id === 3 || f.id === 7 ? 0.78 : 0.92
      effect(f, X, front, events.length)
      g.restore()
    }
    if (front && current && pose >= 0 && runtime.t - current.t < 0.34) {
      const p = palettes[current.id],
        age = (runtime.t - current.t) / 0.34
      let [x, y] = wardrobe.edge() || [X + 54, 280]
      g.save()
      g.globalAlpha *= 1 - age * age
      glow(x, y, 27, p[1])
      star(x, y, 12, p[2])
      star(x, y, 6, white)
      for (let n = 0; n < 6; n++) {
        let a = (n * tau) / 6 + age * 3,
          d = 11 + age * 14
        g.fillStyle = p[2]
        g.fillRect(x + cos(a) * d, y + sin(a) * d, 3, 3)
      }
      g.restore()
    }
    C.drawImage(plane, 0, 0, 400, 400)
  }
})()

export { spellLife, paintMagic }
