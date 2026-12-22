import { mist } from './atmosphere.js'
import { queueBar } from './battle.js'
import { baseId } from '../equipment/state.js'
import { extra, atlas, rects } from './atlas.js'
import { wardrobe, blade } from '../character/wardrobe.js'
import { s } from '../core/save.js'
import { grove } from './bosses.js'
import { C } from '../ui/dom.js'
import { ease, reduceFX, sat } from '../combat/motion.js'
import { mobs } from '../combat/encounter.js'
import { area } from '../world/model.js'
import { runtime, encounter } from '../core/session.js'
import assetfloors from '../../assets/floors.png'
import assetrelics from '../../assets/relics.png'
import assetranges from '../../assets/ranges.png'
import assettrail from '../../assets/trail.png'
import assetprops from '../../assets/props.png'
import assetvista from '../../assets/vista.png'
const woods = (() => {
  const picture = (url) => {
    const im = new Image()
    im.src = url
    return im
  }
  const vista = picture(assetvista),
    props = picture(assetprops),
    trail = picture(assettrail)
  const mod = (a, b) => ((a % b) + b) % b
  let road = 0,
    v = 177,
    cycle = 0,
    lock = 0,
    lastBoss = false,
    start = 0
  let currentZone = -1,
    zoneStart = 0
  const live = () => !runtime.e.b
  function tick(dt) {
    if (currentZone !== area()) {
      currentZone = area()
      zoneStart = road
    }
    let target =
      encounter.dead || runtime.e.b ? 0 : runtime.wait ? 188 : encounter.elapsed < 0.43 ? 174 : 119
    if (runtime.e.b !== lastBoss) {
      lastBoss = runtime.e.b
      start = runtime.t
    }
    v += (target - v) * (1 - Math.exp(-dt * (runtime.e.b ? 6 : 5)))
    road += v * dt
    cycle = mod(cycle + (dt * v) / 83, 1)
    lock += ((runtime.e.b ? 1 : 0) - lock) * (1 - Math.exp(-4 * dt))
    if (!live()) return
    for (let m of mobs) {
      if (!m.h) continue
      const age = m.age + dt,
        first = m.k === 3
      let home = first ? 236 : runtime.e === m ? 221 : 339
      let dest = home + Math.sin(age * (first ? 3 : 4)) * (first ? 8 : 6)
      if (age < 0.38)
        m.x = Math.round((first ? 444 : 531) + (dest - (first ? 444 : 531)) * ease(age / 0.49))
      else m.x = dest + (m.x - dest) * Math.exp(-dt * 6)
    }
  }
  function repeat(width, d, fn) {
    let offset = -mod(d, width)
    for (let i = offset - width; i <= 405 + width; i += width) fn(Math.round(i))
  }
  function strip(img, w, sy, sh, y, h, d) {
    repeat(w * 2, d, (x) => {
      if (x > 404 || x + 2 * w < -4) return
      C.drawImage(img, 0, sy, img.naturalWidth, sh, x, y, w, h)
      C.save()
      C.translate(2 * (x + w), 0)
      C.scale(-1, 1)
      C.drawImage(img, 0, sy, img.naturalWidth, sh, x, y, w, h)
      C.restore()
    })
  }
  const boxes = [
    [0, 0, 797, 990],
    [570, 443, 460, 547],
    [1050, 606, 177, 382],
    [1229, 793, 306, 198],
  ]
  function prop(id, x, Y, h, mirror = false) {
    let [a, b, w, l] = boxes[id],
      W = Math.round((h * w) / l)
    if (x + W / 2 < -3 || x - W / 2 > 403) return
    C.save()
    C.translate(Math.round(x), Y)
    if (mirror) C.scale(-1, 1)
    if (id === 0) {
      C.beginPath()
      C.moveTo(-W / 2, -h)
      C.lineTo(W / 2, -h)
      C.lineTo(W / 2, -h * 0.55)
      C.lineTo(0.205 * W, -h * 0.47)
      C.lineTo(0.205 * W, 0)
      C.lineTo(-W / 2, 0)
      C.closePath()
      C.clip()
    } else if (id === 1) {
      C.beginPath()
      C.moveTo(-W / 2, 0)
      C.lineTo(-W / 2, -h * 0.76)
      C.lineTo(-W * 0.18, -h * 0.85)
      C.lineTo(W * 0.08, -h * 0.9)
      C.lineTo(W * 0.15, -h)
      C.lineTo(W / 2, -h)
      C.lineTo(W / 2, 0)
      C.clip()
    }
    C.drawImage(props, a, b, w, l, -W / 2, -h, W, h)
    C.restore()
  }
  const ranges = picture(assetranges),
    relics = picture(assetrelics),
    floors = picture(assetfloors)
  const routes = [
    null,
    {
      sky: '#05162c',
      haze: '#063a50',
      spark: '#74edff',
      dust: '#a0edff',
      offset: 160,
      far: [
        [0, 50, 154],
        [3, 233, 69],
        [0, 425, 182, 1],
        [2, 635, 85],
      ],
      near: [
        [2, 42, 78],
        [1, 339, 74],
        [0, 547, 197, 1],
        [3, 727, 60],
        [2, 910, 47],
      ],
    },
    {
      sky: '#180e42',
      haze: '#462667',
      spark: '#70efff',
      dust: '#bd98ff',
      offset: 31,
      far: [
        [0, 66, 201],
        [1, 420, 177],
        [0, 716, 123, 1],
      ],
      near: [
        [2, 54, 62],
        [3, 361, 105],
        [0, 581, 189, 1],
        [2, 727, 84],
        [3, 914, 77],
      ],
    },
    {
      sky: '#481334',
      haze: '#542337',
      spark: '#ff9438',
      dust: '#ff9f53',
      offset: 162,
      far: [
        [1, 61, 162],
        [2, 229, 139],
        [1, 537, 93, 1],
        [2, 761, 121, 1],
      ],
      near: [
        [3, 48, 56],
        [0, 425, 113],
        [3, 557, 82, 1],
        [1, 777, 155],
        [0, 951, 87],
      ],
    },
    {
      sky: '#081452',
      haze: '#284987',
      spark: '#b2f9ff',
      dust: '#e2fcff',
      offset: 132,
      far: [
        [0, 57, 217],
        [1, 413, 166],
        [1, 630, 94, 1],
        [0, 750, 190, 1],
      ],
      near: [
        [2, 52, 79],
        [3, 379, 121],
        [0, 578, 208],
        [2, 790, 95, 1],
        [1, 967, 82],
      ],
    },
  ]
  const cuts = [
    [0, 0, 314, 307],
    [314, 0, 309, 307],
    [626, 0, 312, 307],
    [940, 0, 313, 307],
    [0, 314, 312, 304],
    [314, 314, 306, 304],
    [620, 314, 314, 304],
    [940, 314, 313, 304],
    [0, 621, 314, 314],
    [314, 621, 310, 314],
    [626, 621, 311, 314],
    [940, 621, 313, 314],
    [0, 938, 312, 315],
    [314, 938, 310, 315],
    [626, 938, 311, 315],
    [940, 938, 313, 315],
  ]
  function glow(x, y, r, color, opacity) {
    let light = C.createRadialGradient(x, y, 0, x, y, r)
    light.addColorStop(0, color)
    light.addColorStop(1, color + '00')
    C.save()
    C.globalAlpha *= opacity
    C.fillStyle = light
    C.fillRect(x - r, y - r, r * 2, r * 2)
    C.restore()
  }
  function dressing(z, id, x, y, h, flip) {
    if (x + h / 2 < -6 || x - h / 2 > 406) return
    let src = cuts[(z - 1) * 4 + id]
    C.save()
    C.translate(x, y)
    if (flip) C.scale(-1, 1)
    C.drawImage(relics, ...src, -h / 2, -h, h, h)
    const pulse = 0.45 + 0.17 * Math.cos(11 * runtime.t + x * 0.02)
    if (z === 1 && id === 0) glow(h * 0.22, -h * 0.49, h * 0.26, '#ff9a19', pulse)
    if (z === 3 && id === 0) glow(0, -h * 0.79, h * 0.36, '#ff6e11', pulse)
    if (z === 2 && id === 3)
      for (let dx of [-0.33, 0.34]) glow(dx * h, -h * 0.7, h * 0.28, '#59ffef', pulse)
    C.restore()
  }
  function regionalScene(z) {
    if (!ranges.naturalWidth || !floors.naturalWidth || !relics.naturalWidth) return
    let p = routes[z],
      d = (road - zoneStart) * (reduceFX.matches ? 0.28 : 1)
    const top = [0, 1, 314, 628, 941][z],
      high = [0, 310, 311, 310, 312][z]
    let horizon = z === 1 ? 0 : z === 2 ? 55 : 40,
      w = z === 1 ? 1190 : 1050
    C.fillStyle = p.sky
    C.fillRect(-5, -5, 410, 410)
    repeat(2 * w, d * 0.079 + p.offset, (x) => {
      if (x > 405 || x + 2 * w < -5) return
      C.drawImage(ranges, 0, top, 1254, high, x, horizon, w, 307 - horizon)
      C.save()
      C.translate(2 * (x + w), 0)
      C.scale(-1, 1)
      C.drawImage(ranges, 0, top, 1254, high, x, horizon, w, 307 - horizon)
      C.restore()
    })
    let tone = C.createLinearGradient(0, 0, 0, 306)
    tone.addColorStop(0, p.sky)
    tone.addColorStop(horizon / 306, p.sky)
    tone.addColorStop(0.23, p.sky + '00')
    tone.addColorStop(0.55, p.haze + '10')
    tone.addColorStop(1, p.haze + 'c0')
    C.fillStyle = tone
    C.fillRect(-5, 0, 410, 307)
    C.save()
    C.globalAlpha = 0.78
    repeat(861, d * 0.32, (x) => {
      for (let [id, off, h, f] of p.far) dressing(z, id, x + off, 306, h, f)
    })
    C.restore()
    if (z === 2) {
      for (let i = 0; i < 6; i++)
        glow(
          mod(i * 171 - d * 0.39, 620) - 100,
          270 + 12 * Math.sin(i + runtime.t),
          77,
          '#aaaaff',
          0.27,
        )
    }
    mist(z, d)
    repeat(1080, d * 0.65, (x) => {
      for (let [id, off, h, f] of p.near) dressing(z, id, x + off, 305, h, f)
    })
    // Ground tiles share their contact line. The cliff face retains the original region art.
    const sx = z % 2 ? 3 : 630,
      sy = [0, 461, 462, 1066, 1066][z],
      bottom = z <= 2 ? 624 : 1252
    repeat(844, d, (x) => {
      if (x > 405 || x + 844 < -5) return
      C.drawImage(floors, sx, sy, 620, bottom - sy, x, 296, 422, 111)
      C.save()
      C.translate(2 * (x + 422), 0)
      C.scale(-1, 1)
      C.drawImage(floors, sx, sy, 620, bottom - sy, x, 296, 422, 111)
      C.restore()
    })
    repeat(734, d * 1.21, (x) => {
      let id = [0, 2, 2, 3, 2][z]
      dressing(z, id, x + 44, 426, 75)
      dressing(z, id, x + 494, 417, 51, true)
    })
    if (!reduceFX.matches)
      for (let i = 0; i < 22; i++) {
        let x = mod(i * 137 - d * (0.36 + (i % 5) * 0.21), 427) - 12
        let y = mod(i * 71 + runtime.t * (z === 4 ? 44 : -26), 350) + 19
        if (z === 2 && i % 5 === 0) glow(x, y, 11, p.spark, 0.38)
        C.fillStyle = i % 3 ? p.spark : '#fffbe7'
        C.fillRect(Math.round(x), Math.round(y), (i % 3) + 1, z === 3 ? 4 : 2)
      }
    if (lock > 0.01) {
      C.fillStyle = p.sky
      C.save()
      C.globalAlpha = 0.28 * lock
      C.fillRect(-4, -4, 408, 410)
      C.restore()
      glow(291, 265, 140, p.spark, 0.31 * lock)
    }
  }

  function landscape() {
    if (grove.zone()) return regionalScene(grove.zone())
    if (!vista.naturalWidth || !props.naturalWidth || !trail.naturalWidth) return
    let d = road * (reduceFX.matches ? 0.28 : 1)
    strip(vista, 690, 0, 793, 31, 279, d * 0.066 - 109)
    const sky = C.createLinearGradient(0, 0, 0, 68)
    sky.addColorStop(0, '#0676cb')
    sky.addColorStop(0.49, '#0b90ee')
    sky.addColorStop(1, '#0b90ee00')
    C.fillStyle = sky
    C.fillRect(-4, -4, 408, 73)
    // A distant tree line, standing ruins, and separate near trunks.
    repeat(765, d * 0.23, (x) => {
      prop(0, x + 33, 303, 202, true)
      prop(0, x + 522, 299, 184)
      prop(1, x + 444, 301, 125, true)
    })
    mist(0, d)
    C.fillStyle = '#61bfd416'
    C.fillRect(-4, -4, 408, 307)
    repeat(1130, d * 0.52, (x) => {
      prop(1, x + 400, 304, 171)
      prop(0, x + 33, 309, 390)
      prop(0, x + 645, 307, 331, true)
      prop(1, x + 914, 301, 121, true)
      prop(0, x + 1040, 308, 286)
    })
    repeat(460, d * 0.73, (x) => {
      prop(3, x + 60, 309, 52, true)
      prop(3, x + 262, 307, 32)
      prop(2, x + 208, 308, 102)
    })
    // Original forest stone path and bracken are tiled separately.
    repeat(458, d, (x) => {
      C.drawImage(trail, 0, 943, 1254, 311, x, 299, 458, 108)
      prop(3, x, 366, 37)
    })
    repeat(474, d * 1.29, (x) => {
      prop(3, x + 338, 424, 73, true)
      prop(3, x + 125, 433, 67)
    })
    if (lock > 0.01) {
      C.fillStyle = 'rgba(40,9,64,' + lock * 0.21 + ')'
      C.fillRect(0, 0, 400, 400)
      if (runtime.e.b)
        for (let i = 0; i < 18; i++) {
          C.fillStyle = i % 2 ? '#ab66e0' : '#ffb2ed'
          C.fillRect(
            211 + Math.sin(i * 8 + runtime.t) * 94 + 80,
            300 - mod(i * 124 + (runtime.t - start) * 51, 160),
            3,
            3,
          )
        }
    }
  }
  function leg(x, y, step, back) {
    // The grounded foot travels with the road. The knee bends forward in the recovery phase.
    const z = mod(step, 1),
      swing = sat((z - 0.4) / 0.6)
    let X =
      x +
      (z < 0.4
        ? 16.6 - z * 83
        : -16.6 * Math.cos(swing * Math.PI) - 8 * Math.sin(swing * Math.PI * 2))
    let Y = 314 - 19 * Math.sin(Math.PI * swing) ** 1.4 * (1.28 - 0.64 * swing)
    let dx = X - x,
      dy = Y - y,
      L = Math.hypot(dx, dy) || 1
    let bend = Math.sqrt(Math.max(0, 21 * 21 - (L * L) / 4))
    let K = x + dx / 2 + (dy / L) * bend,
      J = y + dy / 2 - (dx / L) * bend
    const line = (c, w, ...p) => {
      C.lineWidth = w
      C.strokeStyle = c
      C.beginPath()
      C.moveTo(p[0], p[1])
      for (let j = 2; j < p.length; j += 2) C.lineTo(p[j], p[j + 1])
      C.stroke()
    }
    C.save()
    C.lineCap = 'round'
    C.lineJoin = 'round'
    let dark = '#1a1024',
      base = back ? '#595171' : '#94869b',
      light = back ? '#a19ab4' : '#f8ece2'
    if (s.mode === 1) {
      base = back ? '#441e32' : '#4b3646'
      light = back ? '#a73625' : '#ff9034'
    } else if (s.mode === 2) {
      base = back ? '#23385f' : '#5273ac'
      light = back ? '#91b1dc' : '#ecffff'
    }
    let dye = wardrobe.legColors()
    if (dye) {
      base = dye[back ? 1 : 2]
      light = dye[back ? 3 : 5]
    }
    line(dark, 15, x, y, K, J)
    line('#392842', 11, x, y, K, J)
    line('#5b485a', 4, x - 1, y - 1, K, J - 2)
    line(dark, 12, K, J, X, Y)
    line(base, 8, K, J, X, Y)
    line(light, 2.6, K + 2, J, X + 2, Y - 1)
    line(dark, 12, K, J, K + 1, J)
    line(base, 9, K, J, K + 1, J)
    line(light, 4, K + 1, J - 2, K + 3, J - 1)
    C.translate(X, Y)
    C.rotate(Math.sin(swing * Math.PI) * (1.16 - 0.7 * swing) - 0.12)
    line(dark, 10, -1, 2, 8, 3)
    line('#754031', 7, -1, 2, 8, 3)
    line('#c68b54', 3, 0, 0, 8, 1)
    line(base, 5, 0, -1, 5, -1)
    line(light, 2, 2, -3, 6, -2)
    line('#251628', 2, -4, 6, 10, 6)
    line('#b07642', 1, -4, 5, 8, 5)
    C.restore()
  }
  function runner(k, x, vital, a) {
    const z = Math.floor(cycle * 24) / 24
    let y = Math.round(280 + 3.6 * Math.cos((z - 0.19) * Math.PI * 4))
    let style = k === 1 ? 1 : k === 2 ? 2 : 0
    let file = style === 0 ? extra : atlas
    let [sx, sy, w, h, hip, scale] = [
      [0, 0, 313, 216, 156, 0.411],
      [454, 46, 246, 231, 156, 0.36],
      [848, 117, 389, 151, 169, 0.372],
    ][style]
    let cx = Math.round(x - hip * scale),
      cy = y - Math.round((h - 18) * scale)
    C.save()
    C.fillStyle = '#13162988'
    C.beginPath()
    C.ellipse(x, 321, 35, 5, 0, 0, 7)
    C.fill()
    if (!reduceFX.matches) {
      for (let i = 0; i < 6; i++) {
        let q = mod(cycle * 2 + i * 0.163, 1)
        C.fillStyle = area() ? routes[area()].dust + 'ac' : i % 2 ? '#edc689aa' : '#fff7ca99'
        C.fillRect(
          Math.round(x - 11 - 55 * q),
          Math.round(321 - 14 * q * ((i % 3) + 1) * 0.5),
          6 - 4 * q,
          3,
        )
      }
    }
    leg(x - 3, y + 1, z + 0.5, true)
    leg(x + 3, y, z, false)
    // Draw the free end of the cloak with stepped wind offsets, retaining a rigid shoulder and blade.
    let tail = style === 1 ? 71 : style === 2 ? 112 : 99
    for (let j = 0; j < tail; j += 4) {
      let flap = Math.round(4 * (1 - j / tail) * Math.sin(cycle * 12.57 + j * 0.044))
      C.drawImage(
        file,
        sx + j,
        sy,
        Math.min(4, tail - j),
        h,
        cx + j * scale,
        cy + flap,
        Math.min(4, tail - j) * scale,
        h * scale,
      )
    }
    C.drawImage(
      file,
      sx + tail,
      sy,
      w - tail,
      h,
      cx + tail * scale,
      cy,
      (w - tail) * scale,
      h * scale,
    )
    if (style)
      blade(
        style,
        rects[style],
        cx + (w * scale) / 2,
        cy + rects[style][3] * scale,
        w * scale,
        rects[style][3] * scale,
      )
    else {
      const color = { 2: '#ff691d', 4: '#41efaf', 7: '#ffcb43', zone3: '#ff5129' }[
        baseId(s.gear[0])
      ]
      if (color) {
        C.fillStyle = color
        C.fillRect(x + 24, cy + 71, 32, 3)
      }
    }
    C.restore()
    queueBar(x, 179, vital, true)
  }
  return {
    tick,
    live,
    landscape,
    runner,
    leg,
    stride: () => cycle,
    read: () => ({
      distance: Math.round(road),
      speed: Math.round(v),
      stride: +cycle.toFixed(2),
      arena: runtime.e.b,
    }),
  }
})()

export { woods }
