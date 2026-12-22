import { createGrowth } from './growth.js'
import { flecks } from '../render/effects.js'
import { max } from './stats.js'
import { queueBar } from '../render/battle.js'
import { woods } from '../render/scenery.js'
import { modes } from '../ui/navigation.js'
import { D, C, $ } from '../ui/dom.js'
import { showRole, rc } from './panel.js'
import { runtime, encounter } from '../core/session.js'
import { reduceFX, swing, sat, ease } from '../combat/motion.js'
import { s } from '../core/save.js'
import { baseId } from '../equipment/state.js'
import assetheroes from '../../assets/heroes.png'
const wardrobe = (() => {
  const sheet = new Image()
  sheet.src = assetheroes
  const colorsByClass = ['#ffe99b', '#ff793b', '#82dfff']
  // Source rectangle, belt pivot and grip anchor in original atlas pixels.
  const poseRows = [
    [
      [16, 62, 221, 255, 157, 217, 176, 199],
      [273, 75, 250, 242, 420, 207, 472, 201],
      [534, 66, 208, 253, 665, 202, 721, 191],
      [755, 59, 227, 259, 900, 208, 837, 103],
      [997, 89, 292, 228, 1156, 216, 1265, 191],
      [1300, 70, 223, 248, 1440, 211, 1434, 193],
    ],
    [
      [9, 376, 230, 261, 157, 531, 175, 511],
      [262, 392, 266, 246, 417, 528, 471, 517],
      [521, 381, 222, 259, 665, 525, 721, 505],
      [759, 376, 220, 261, 900, 525, 837, 421],
      [1001, 405, 287, 231, 1155, 537, 1264, 508],
      [1287, 388, 233, 249, 1442, 525, 1441, 514],
    ],
    [
      [10, 700, 234, 282, 157, 869, 172, 852],
      [263, 708, 268, 272, 417, 866, 471, 850],
      [525, 702, 218, 278, 665, 855, 720, 840],
      [751, 702, 239, 280, 900, 865, 837, 740],
      [990, 725, 299, 256, 1157, 873, 1267, 837],
      [1294, 713, 229, 268, 1446, 864, 1444, 843],
    ],
  ]
  const blades = {
    0: [36, '#deedff', '#7e91ae', '#edf7ff', '#c58d43', '#fce8a4'],
    4: [46, '#47f2aa', '#087c68', '#a4ffda', '#c98e30', '#ffef92'],
    2: [43, '#ff6132', '#962037', '#ffdb73', '#702442', '#f19230'],
    7: [48, '#ffdb49', '#c27722', '#ffffce', '#df942a', '#fff192'],
    zone3: [49, '#ff471f', '#89113b', '#ffba24', '#552139', '#e74a1b'],
  }
  function surface(w, h) {
    let a = document.createElement('canvas')
    a.width = w
    a.height = h
    return a
  }
  const cache = {},
    icons = {}
  function forge(id) {
    let [L, col, shade, lit, brass, edge] = blades[id],
      a = surface(66, 29),
      c = a.getContext('2d')
    const dark = '#160f28',
      pixel = (x, y, color, w = 1, h = 1) => {
        c.fillStyle = color
        c.fillRect(x + 10, y + 14, w, h)
      }
    const gem = (x, y, n, color) => {
      for (let j = -n; j <= n; j++)
        pixel(x - n + Math.abs(j), y + j, color, 2 * (n - Math.abs(j)) + 1)
    }
    pixel(-9, -2, dark, 19, 5)
    pixel(-8, -1, brass, 17, 3)
    pixel(-7, -1, edge, 13)
    for (let i = -6; i < 6; i += 3) pixel(i, -1, '#532736', 1, 3)
    gem(-8, 0, 2, dark)
    gem(-8, 0, 1, edge)
    for (let x = 5; x <= L; x++) {
      let h =
        id == 0
          ? 3
          : id == 4
            ? 2 + (x > 26 ? 1 : 0)
            : id == 2
              ? 3 + Math.floor(((x - 4) % 9) / 3)
              : id == 7
                ? 4
                : 5 + (x % 9 < 4 ? 1 : 0)
      h = Math.min(h, Math.round((L - x) * 0.34))
      let b =
        id == 4
          ? -Math.floor(Math.max(0, x - 29) / 6)
          : id == 2
            ? -Math.floor(Math.max(0, x - 28) / 5)
            : 0
      pixel(x, b - h - 1, dark, 1, 2 * h + 3)
      if (h < 1) {
        if (x < L) pixel(x, b, lit)
        continue
      }
      pixel(x, b - h, col, 1, h)
      pixel(x, b, shade, 1, h + 1)
      pixel(x, b - h, lit)
      pixel(x, b + h, col)
      pixel(x, b, lit)
      if (id === 'zone3' && h >= 4) {
        pixel(x, b - 2, '#431735', 1, 5)
        pixel(x, Math.round(2 * Math.sin(x * 0.47)), lit)
        if (x % 7 < 2) pixel(x, -3, col, 1, 6)
      }
      if (id == 7 && x % 8 === 0 && x < 40) {
        gem(x, 0, 2, shade)
        gem(x, 0, 1, lit)
      }
      if (id == 2 && x % 9 < 3 && x < 35) pixel(x, b - 1, '#51122e', 1, 3)
    }
    for (let sign of [-1, 1]) {
      const extent = id == 0 ? 6 : id == 4 ? 8 : 10
      for (let j = 0; j <= extent; j++) {
        const x =
          5 +
          (id == 0
            ? 0
            : id == 4
              ? Math.floor(j * j * 0.064)
              : id == 2
                ? -Math.floor(j * 0.47)
                : Math.floor(j * 0.65))
        pixel(x - 2, j * sign - 1, dark, 5, 3)
        pixel(x - 1, j * sign, brass, 3)
        pixel(x, j * sign, edge)
      }
      if (id == 7 || id === 'zone3')
        for (let j = 0; j < 6; j++) {
          pixel(9 + j, sign * (4 + Math.floor(j * 0.5)) - 1, dark, 3, 3)
          pixel(9 + j, sign * (4 + Math.floor(j * 0.5)), edge, 2)
        }
    }
    gem(6, 0, id == 0 ? 3 : 5, dark)
    gem(6, 0, id == 0 ? 2 : 4, brass)
    gem(6, 0, id == 0 ? 1 : 3, edge)
    if (id != 0) {
      gem(6, 0, 2, id == 7 ? '#4054dd' : shade)
      pixel(6, -1, 'white')
    }
    cache[id] = a
    const tile = surface(96, 96),
      q = tile.getContext('2d')
    q.imageSmoothingEnabled = false
    q.translate(48, 48)
    q.rotate(-Math.PI / 4)
    q.scale(108 / (L + 12), 2)
    q.drawImage(a, -(L + 11) / 2, -14)
    icons[id] = tile.toDataURL()
  }
  for (let key in blades) forge(key)
  const equipped = () => baseId(s.gear[0]),
    swatch = () => blades[equipped()] || blades[0]
  const { gallery, growthState, skin, mantle, armor, dyes, tier, radiance, enchant } = createGrowth(
    { sheet, poseRows, surface, display, equipped, swatch, showRole },
  )
  const weaponIcon = (j) => icons[baseId(j)]
  let tip = null
  function sword(c, x, y, angle, scale, id) {
    let [L, col] = blades[id],
      u = scale * (id == 0 ? 1.08 : 1)
    c.save()
    c.translate(x, y)
    c.rotate(angle)
    c.scale(u, u)
    if ((id != 0 || tier()) && !reduceFX.matches) {
      c.shadowColor = radiance() || col
      c.shadowBlur = c === rc ? 16 : 6
    }
    c.drawImage(cache[id], -10, -14)
    c.shadowBlur = 0
    enchant(c, L, id)
    if (!reduceFX.matches && id != 0 && !tier()) {
      let v = (runtime.t * 0.61) % 1
      if (v < 0.62) {
        c.fillStyle = '#ffffffca'
        c.fillRect(10 + ((L - 14) * v) / 0.62, -2, 1.5, 4)
      }
      c.fillStyle = col
      for (let j = 0; j < (id == 4 ? 3 : 6); j++) {
        let y = (runtime.t * 14 + j * 9) % 15
        c.globalAlpha = 1 - y / 15
        c.fillRect(13 + ((j * 13) % (L - 14)), -3 - y, 1.6, 1.6)
      }
    }
    c.restore()
    if (c === C) tip = [x + L * u * Math.cos(angle), y + L * u * Math.sin(angle)]
  }
  function shield(c, x, y, w) {
    const id = baseId(s.gear[5]),
      stone = id === 'zone1',
      rare = id === 17
    c.save()
    c.translate(x, y)
    c.scale(w / 28, w / 28)
    let poly = (color, ...a) => {
      c.fillStyle = color
      c.beginPath()
      for (let i = 0; i < a.length; i += 2) c.lineTo(a[i], a[i + 1])
      c.closePath()
      c.fill()
    }
    for (let i = 0; i < 4; i++) {
      poly(
        ['#0c1029', stone ? '#c3faff' : '#ffda72', '#704227', rare ? '#753580' : '#173e92'][i],
        -14,
        -12,
        0,
        -17,
        14,
        -12,
        12,
        5,
        7,
        12,
        0,
        18,
        -7,
        12,
        -12,
        5,
      )
      c.scale(0.89, 0.89)
    }
    poly(stone ? '#18cbde' : '#467dea', 0, -16, 13, -11, 11, 5, 0, 17)
    poly('#f1be5c', -11, -5, 0, -1, 11, -5, 2, 4, 0, 14, -2, 4)
    poly('#fff6cb', 0, -12, 5, -3, 0, 4, -5, -3)
    poly(stone ? '#08b9ff' : rare ? '#ff4480' : '#45dfff', 0, -9, 3, -3, 0, 1, -3, -3)
    c.restore()
  }
  // Only cache the cropped silhouettes; cape motion remains independent.
  const outlines = new Map()
  function outline(art, mode, i, sx, sy, w, h) {
    const key = mode * 10 + i
    if (!outlines.has(key)) {
      const a = surface(w, h),
        q = a.getContext('2d')
      q.drawImage(art, sx, sy, w, h, 0, 0, w, h)
      q.globalCompositeOperation = 'source-in'
      q.fillStyle = ['#fff1ae', '#ffab5c', '#a3eaff'][mode]
      q.fillRect(0, 0, w, h)
      outlines.set(key, a)
    }
    return outlines.get(key)
  }
  function pose(c, mode, i, X, Y, zoom, theta, id, step, run) {
    const [sx, sy, w, h, hip, belt, gx, gy] = poseRows[mode][i]
    let sc = [0.36, 0.36, 0.345][mode] * zoom,
      left = X - (hip - sx) * sc,
      top = Y - (belt - sy) * sc
    let handX = X + (gx - hip) * sc,
      handY = Y + (gy - belt) * sc
    const art = skin(mode)
    mantle(c, X, Y, zoom)
    let cap = i === 3 ? 50 : i === 4 ? 99 : 72
    c.save()
    if (run) {
      let hem = Y + 9
      c.beginPath()
      c.moveTo(left - 2, top - 4)
      c.lineTo(left + w * sc + 3, top - 4)
      c.lineTo(left + w * sc + 3, Y + 1)
      c.lineTo(X + 14, Y + 1)
      c.lineTo(X - 4, hem + 7)
      c.lineTo(X - 28, hem)
      c.lineTo(left - 2, hem + 9)
      c.closePath()
      c.clip()
    }
    if (reduceFX.matches || i === 5) cap = 0
    let srcEnd = run ? Math.min(h, belt - sy + 52) : h
    if (c === C && !reduceFX.matches) {
      const rim = outline(art, mode, i, sx, sy, w, h)
      c.save()
      c.globalAlpha *= 0.6
      c.drawImage(rim, 0, 0, w, srcEnd, left - 1.1, top - 1.25, w * sc, srcEnd * sc)
      c.restore()
    }
    for (let n = 0; n < cap; n += 4) {
      let dy = Math.round(zoom * (run ? 3 : 1.6) * (1 - n / cap) * Math.sin(step + n * 0.053))
      c.drawImage(
        art,
        sx + n,
        sy,
        Math.min(4, cap - n),
        srcEnd,
        left + n * sc,
        top + dy,
        Math.min(4, cap - n) * sc,
        srcEnd * sc,
      )
    }
    c.drawImage(
      art,
      sx + cap,
      sy,
      w - cap,
      srcEnd,
      left + cap * sc,
      top,
      (w - cap) * sc,
      srcEnd * sc,
    )
    c.restore()
    sword(c, handX, handY, theta, zoom, id)
    // Glove covers the hilt and moves with the selected body frame.
    c.drawImage(art, gx - 10, gy - 11, 21, 22, handX - 10 * sc, handY - 11 * sc, 21 * sc, 22 * sc)
    if (mode === 2) shield(c, X + (i === 4 ? 7 : -6) * zoom, Y - 3 * zoom, 26 * zoom)
  }
  function display(c, mode, X, base, zoom, id, animated) {
    if (!sheet.naturalWidth) return
    const p = poseRows[mode][0],
      breathe = animated && !reduceFX.matches ? Math.sin(runtime.t * 3) : 0
    let belt = base - (p[1] + p[3] - 5 - p[5]) * [0.36, 0.36, 0.345][mode] * zoom
    pose(
      c,
      mode,
      0,
      X,
      belt,
      zoom,
      [-0.21, -0.34, -0.51][mode] + breathe * 0.023,
      id,
      animated ? runtime.t * 3 : 0,
      false,
    )
  }
  function showcase() {
    let c = rc
    c.clearRect(0, 0, 800, 640)
    c.imageSmoothingEnabled = false
    const color = dyes[armor()]?.[7] || colorsByClass[s.mode]
    let glow = c.createRadialGradient(400, 350, 30, 400, 350, 248)
    glow.addColorStop(0, color + '55')
    glow.addColorStop(1, color + '00')
    c.fillStyle = glow
    c.fillRect(100, 65, 600, 554)
    for (let i = 0; i < 26; i++) {
      let y = 477 - ((runtime.t * 43 + i * 47) % 305)
      c.fillStyle = color
      c.globalAlpha = 0.5 + 0.48 * Math.sin(i + runtime.t * 3)
      c.fillRect(186 + ((i * 97) % 425), y, 4, 5)
    }
    c.globalAlpha = 1
    c.fillStyle = '#1e122a99'
    c.beginPath()
    c.ellipse(376, 472, 133, 15, 0, 0, 7)
    c.fill()
    display(c, s.mode, 356, 476, 3.52, equipped(), true)
  }
  function choices() {
    showRole(
      '职业切换',
      modes
        .map(
          (n, i) =>
            '<div class="row job"><canvas width="220" height="194"></canvas><div class=grow><strong style="color:' +
            colorsByClass[i] +
            '">' +
            n +
            '</strong><br><small>' +
            ['暴击 +20% · 攻速 +8%', '普攻点燃 · 灼烧回血 4%', '生命 +750 · 减伤 35% · 反伤 150'][
              i
            ] +
            '</small></div><button class=frame ' +
            (s.mode == i
              ? 'disabled data-active=true>✓ 当前'
              : 'onclick="equip(-1,' + i + ')">切换') +
            '</button></div>',
        )
        .join(''),
    )
    D.querySelectorAll('.job canvas').forEach((a, i) => {
      let c = a.getContext('2d')
      c.imageSmoothingEnabled = false
      display(c, i, 86, 180, 1.69, equipped(), false)
    })
  }
  let last = -1
  function portrait() {
    if (!sheet.naturalWidth || last === s.mode + 10 * armor()) return
    const pic = surface(128, 112),
      c = pic.getContext('2d')
    const [sx, sy, w] = [
      [89, 61, 144],
      [82, 376, 154],
      [74, 697, 164],
    ][s.mode]
    c.imageSmoothingEnabled = false
    c.drawImage(skin(s.mode), sx, sy, w, w * 0.875, 0, 0, 128, 112)
    const host = $('#portrait')
    host.replaceChildren(pic)
    host.style.setProperty('--tint', dyes[armor()]?.[7] || colorsByClass[s.mode])
    last = s.mode + 10 * armor()
  }
  sheet.onload = () => {
    portrait()
    if (runtime.page === 0) showcase()
  }
  function fight(k, x, part, a) {
    tip = null
    if (!sheet.naturalWidth) return false
    const run = woods.live() || encounter.elapsed < 0.21,
      mode = s.mode,
      id = equipped(),
      z = woods.stride()
    const rushing = part === '命中',
      hurt = part === '受击',
      down = part === '倒地',
      prep = k === 1
    let i = down || hurt ? 5 : prep ? 3 : k === 2 ? 4 : run ? (z < 0.5 ? 1 : 2) : 0
    let stride = run && !down && !hurt
    let theta =
      i === 3 ? [-0.96, -1.15, -1.38][mode] : i === 4 ? -0.13 : i === 5 ? 0.5 : run ? -0.12 : -0.24
    if (i === 4 && swing?.spell == null) {
      let v = sat(a / 0.16)
      theta =
        (swing?.mode === 2 ? -0.1 : (swing?.mode === 1 ? -1 : 1) * (-0.47 + v * 0.83)) +
        (mode === 1 ? 0.13 : mode === 2 ? -0.12 : 0)
    }
    if (i === 1 || i === 2) {
      theta += 0.09 * Math.sin(z * Math.PI * 2)
      if (a < 0.34 && swing?.spell == null)
        theta += [0.41, -0.35, 0.04][swing.mode] * (1 - ease((a - 0.15) / 0.19))
    }
    if (i === 3 && part === '蓄力') theta *= 0.55 + 0.45 * ease(1 - runtime.hit / 0.19)
    if (!rushing && mode === 2 && i === 0) theta = -0.54
    const p = poseRows[mode][i],
      sc = mode === 2 ? 0.345 : 0.36
    let y = stride
      ? Math.round(
          279 + 2.8 * Math.cos((z - 0.19) * Math.PI * 4) + (prep ? 2 : 0) + (i === 4 ? 2 : 0),
        )
      : 322 - (p[1] + p[3] - 5 - p[5]) * sc
    C.save()
    C.fillStyle = '#13162988'
    C.beginPath()
    C.ellipse(x, 321, stride ? 29 + (y - 279) * 0.8 : 32, 4.5, 0, 0, 7)
    C.fill()
    if (stride) {
      woods.leg(x - 3, y + 1, z + 0.5, true)
      woods.leg(x + 3, y, z, false)
      if (!reduceFX.matches)
        for (let n = 0; n < 5; n++) {
          const u = (z * 2 + 0.22) % 1
          if (u > 0.78) continue
          const q = u / 0.78
          C.fillStyle = n % 2 ? '#d4985ea0' : '#fff1b1af'
          C.fillRect(
            Math.round(x - 14 - q * (22 + n * 6)),
            Math.round(320 - Math.sin(q * Math.PI) * (3 + n * 2)),
            Math.ceil(5 * (1 - q)),
            2,
          )
        }
    }
    if (down) {
      C.translate(x, 321)
      C.rotate(-1.43 * ease((1 - Math.max(encounter.dead, 0)) / 0.58))
      C.translate(-x, -321)
      x += 19
    }
    if (i === 4 && a < 0.15 && !reduceFX.matches) {
      C.save()
      C.globalAlpha = 0.22 * (1 - a / 0.15)
      pose(C, mode, i, x - 19, y, 1, theta, id, z * 12.57, stride)
      C.restore()
    }
    pose(C, mode, i, x, y, 1, theta, id, stride ? z * 12.57 : runtime.t * 4, stride)
    C.restore()
    if (!down) queueBar(x, 179, s.hp / max(), true)
    return true
  }
  function trace(u) {
    if (reduceFX.matches) return
    let col = swatch()[1],
      x = swing.x - 28
    if (s.mode === 1) flecks(x, 270, u / 0.25, 13, '#ff7132')
    else if (s.mode === 2) flecks(x - 15, 313, u / 0.25, 10, '#94dcff', true)
    if (equipped() != 0 || tier()) flecks(x - 16, 260, u / 0.25, 7 + 2 * tier(), radiance() || col)
  }
  return {
    gallery,
    growthState,
    legColors: () => dyes[armor()],
    fight,
    choices,
    portrait,
    showcase,
    weaponIcon,
    trace,
    edge: () => tip,
    color: () => (tier() ? radiance() : equipped() == 0 ? colorsByClass[s.mode] : swatch()[1]),
  }
})()
function hero() {
  wardrobe.showcase()
}
function classes() {
  wardrobe.choices()
}

function blade(k, r, x, y, w, h) {
  let color = { 2: '#ff691d', 4: '#41efaf', 7: '#ffcb43', zone3: '#ff5129' }[baseId(s.gear[0])]
  if (!color || k > 2) return
  let [a, b, u, v] = [
    [268, 230, 378, 230],
    [564, 109, 673, 51],
    [1125, 224, 1227, 222],
  ][k]
  C.save()
  C.translate(x - w / 2, y - h)
  C.scale(w / r[2], h / r[3])
  C.beginPath()
  C.moveTo(a - r[0], b - r[1])
  C.lineTo(u - r[0], v - r[1])
  C.strokeStyle = color
  C.lineWidth = 15
  C.shadowColor = color
  C.shadowBlur = 8
  C.stroke()
  C.lineWidth = 5
  C.strokeStyle = '#fffadc'
  C.stroke()
  C.restore()
}

export { wardrobe, hero, blade, classes }
