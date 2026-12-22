import { suits, levels, titles, forgeTier } from '../equipment/progression.js'
import { eq, grades, rank, colors } from '../equipment/catalog.js'
import { s } from '../core/save.js'
import { runtime } from '../core/session.js'
import { reduceFX } from '../combat/motion.js'
import { baseId } from '../equipment/state.js'
import { D } from '../ui/dom.js'
export function createGrowth({ sheet, poseRows, surface, display, equipped, swatch, showRole }) {
  // Armor is derived from the equipped chest. Preview overrides never touch the save.
  const dyes = [
    null,
    ['#102731', '#144645', '#22816a', '#50c38a', '#abedaf', '#ffffd7', '#f5c268', '#95ffab'],
    ['#20143d', '#41276a', '#6941ad', '#a670eb', '#ebbcff', '#fff2fc', '#ffda77', '#f29dff'],
    ['#0c1e49', '#123973', '#136cba', '#34c5ef', '#98f9ff', '#f4ffff', '#caefff', '#60faff'],
  ]
  const shoulders = [
    [
      [145, 161],
      [421, 173],
      [669, 166],
      [883, 157],
      [1185, 185],
      [1402, 178],
    ],
    [
      [140, 472],
      [418, 481],
      [661, 468],
      [882, 469],
      [1181, 489],
      [1398, 483],
    ],
    [
      [128, 800],
      [410, 806],
      [661, 796],
      [878, 787],
      [1167, 816],
      [1392, 816],
    ],
  ]
  let preview = null
  const armor = () => (preview ? preview.a : Math.max(0, suits.indexOf(baseId(s.gear[1]))))
  const tier = () => (preview ? preview.f : forgeTier(s.forge))
  const radiance = () => ['', swatch()[1], '#f4a6ff', '#ffcf52'][tier()]
  const skins = new Map()
  function skin(m) {
    const a = armor()
    if (!a || !sheet.naturalWidth) return sheet
    const key = a * 3 + m
    if (skins.has(key)) return skins.get(key)
    const g = surface(sheet.width, sheet.height),
      c = g.getContext('2d'),
      palette = dyes[a].map((v) => v.match(/[a-f0-9]{2}/gi).map((q) => parseInt(q, 16)))
    // Only populate this class row. Keep the face, hair, outlines and gold details intact.
    poseRows[m].forEach(([x, y, w, h, hip, belt], i) => {
      c.drawImage(sheet, x, y, w, h, x, y, w, h)
      let frame = c.getImageData(x, y, w, h),
        d = frame.data,
        [cx, cy] = shoulders[m][i]
      for (let j = 0; j < d.length; j += 4) {
        if (d[j + 3] < 80) continue
        const X = x + ((j / 4) % w),
          Y = y + Math.floor(j / 4 / w),
          r = d[j],
          v = d[j + 1],
          b = d[j + 2],
          hi = Math.max(r, v, b),
          lo = Math.min(r, v, b)
        if (hi < 43) continue
        let cloth = X < cx - (m === 2 ? 29 : 18) && Y > cy - 33 && Y < belt + 52
        let metal = (Y > cy - 16 || (i === 3 && X < cx - 16)) && hi - lo < Math.max(50, hi * 0.36)
        if (cloth && (m === 2 ? b > r + 24 : r > b + 24)) {
          let idx = Math.min(4, Math.floor((hi - 32) / 47))
          if (m === 1 && v > 102) idx = 5
          if (m !== 2 && X < cx - 35 && d[j + 4 * w * 8 + 3] < 70 && d[j + 4 * w * 3 + 3] > 100)
            idx = 6
          else if (m === 0 && hi > 190 && v > 60) idx = 4
          ;[d[j], d[j + 1], d[j + 2]] = palette[idx]
        } else if (metal) {
          let idx = Math.min(5, Math.floor((hi - 20) / 41))
          if (m === 1) idx = Math.max(0, idx - 1)
          ;[d[j], d[j + 1], d[j + 2]] = palette[idx]
        }
      }
      c.putImageData(frame, x, y)
      // Layered, faceted shoulder ornaments anchored independently for each pose.
      c.save()
      c.translate(cx, cy)
      c.scale(m === 2 ? 1.34 : 1, m === 2 ? 1.34 : 1)
      const p = dyes[a],
        poly = (color, ...pts) => {
          c.beginPath()
          for (let n = 0; n < pts.length; n += 2) c.lineTo(pts[n], pts[n + 1])
          c.closePath()
          c.lineWidth = 2.4
          c.strokeStyle = '#130f29'
          c.stroke()
          c.fillStyle = color
          c.fill()
        }
      for (let k = a - 1; k >= 0; k--) {
        let u = -20 + k * 4,
          v = 3 - k * 13
        poly(p[6], 6, 6, u - 14, v - 4, u - 11, v + 6, -10, 11)
        poly(p[3], 1, 4, u - 9, v, -8, 7)
      }
      poly(p[6], -17, -3, 0, -14, 16, -2, 11, 10, 0, 17, -14, 9)
      poly(p[1], -12, -2, 0, -10, 12, -1, 8, 7, 0, 13, -10, 6)
      poly(p[7], 0, -8, 7, 0, 0, 10, -7, 0)
      c.fillStyle = '#fff'
      c.fillRect(-3, -5, 4, 5)
      c.restore()
    })
    // Keep at most two recently viewed armor rows.
    if (skins.size >= 2) skins.delete(skins.keys().next().value)
    skins.set(key, g)
    return g
  }
  function glint(c, x, y, r, col) {
    c.fillStyle = col
    c.fillRect(x - r, y - r * 0.19, r * 2, r * 0.38)
    c.fillRect(x - r * 0.19, y - r, r * 0.38, r * 2)
    c.fillStyle = '#fff'
    c.fillRect(x - r * 0.31, y - r * 0.31, r * 0.62, r * 0.62)
  }
  function enchant(c, L, id) {
    const f = tier()
    if (!f) return
    let hue = radiance(),
      phase = reduceFX.matches ? 0.38 : (runtime.t * 0.58) % 1
    const curve = (x) =>
      id == 4
        ? -Math.floor(Math.max(0, x - 29) / 6)
        : id == 2
          ? -Math.floor(Math.max(0, x - 28) / 5)
          : 0
    c.save()
    if (f >= 2) {
      for (let x = 14; x < L - 5; x += 10) {
        let y = curve(x)
        c.fillStyle = '#391747'
        c.fillRect(x - 2, y - 2, 5, 5)
        c.fillStyle = hue
        c.fillRect(x - 1, y - 2, 3, 5)
        c.fillRect(x - 2, y - 1, 5, 3)
        c.fillStyle = '#fff'
        c.fillRect(x, y - 1, 1, 3)
      }
    }
    if (f === 3) {
      for (let k of [-1, 1]) {
        for (let i = 0; i < 12; i++) {
          let y = k * (3 + Math.floor(i * 0.78))
          c.fillStyle = '#693333'
          c.fillRect(6 + i, y - 1, 3, 3)
          c.fillStyle = hue
          c.fillRect(6 + i, y, 3, 1)
        }
        glint(c, 18, k * 12, 3, '#ffdb63')
      }
    }
    let x = 11 + (L - 12) * phase
    glint(c, x, curve(x) - 2, 3 + f, hue)
    if (!reduceFX.matches)
      for (let j = 0; j < f * 3; j++) {
        let q = (runtime.t * 0.89 + j * 0.31) % 1
        c.globalAlpha = 1 - q
        c.fillStyle = hue
        c.fillRect(12 + ((j * 11) % (L - 11)), -4 - q * (9 + f * 4), 2, 2)
      }
    c.restore()
  }
  function mantle(c, x, y, z) {
    let a = armor()
    if (!a || reduceFX.matches) return
    for (let j = 0; j < 2 * a; j++) {
      let u = (runtime.t * 0.63 + j * 0.37) % 1
      glint(
        c,
        x - (23 + 22 * u) * z,
        y + ((j % 3) * 7 - 19 - u * 10) * z,
        (1 + Math.sin(u * Math.PI)) * z,
        dyes[a][7],
      )
    }
  }
  function growthState() {
    let a = armor(),
      f = tier()
    return {
      armor: eq[s.gear[1]][0],
      quality: grades[rank[s.gear[1]]],
      forge: s.forge,
      stage: titles[f],
      next: levels[f + 1] ?? null,
    }
  }
  function gallery(a = armor(), f = tier()) {
    let id = suits[a],
      color = colors[rank[id]],
      actual = a === armor() && f === tier()
    let buttons = (list, sel, params) =>
      '<div class="looks">' +
      list
        .map(
          (v, i) =>
            '<button class="frame" aria-pressed="' +
            (i === sel) +
            '" onclick="wardrobe.gallery(' +
            params(i) +
            ')">' +
            v +
            '</button>',
        )
        .join('') +
      '</div>'
    showRole(
      '外观成长',
      '<div class="atelier"><canvas width="600" height="350"></canvas><b style="color:' +
        color +
        '">' +
        eq[id][0] +
        ' · ' +
        titles[f] +
        '</b></div>' +
        buttons(['旅者', '古树', '星辉', '冰龙'], a, (i) => i + ',' + f) +
        buttons(
          levels.map((v, i) => '+' + v + ' ' + titles[i]),
          f,
          (i) => a + ',' + i,
        ) +
        '<p>' +
        [
          '旅者护甲保留职业原色',
          '古树重甲染上林绿，肩甲镶嵌翡翠',
          '星辉战甲配紫色披风与双层金翼',
          '冰龙战甲配霜蓝披风与三重冰棱',
        ][a] +
        '。' +
        ['武器保留原有光泽', '剑锋泛起流光', '剑身浮现发光铭文', '金翼护手展开，剑身亮起金色铭文'][
          f
        ] +
        '。</p>' +
        '<small>穿戴胸甲改变外观，换剑保留强化等级。</small>' +
        '<button class="gold" onclick="wardrobe.gallery()" ' +
        (actual ? 'disabled>当前外观' : ' >返回当前外观') +
        ' · ' +
        eq[s.gear[1]][0] +
        ' / +' +
        s.forge +
        '</button>',
    )
    const c = D.querySelector('.atelier canvas').getContext('2d')
    c.imageSmoothingEnabled = false
    preview = { a, f }
    try {
      display(c, s.mode, 271, 331, 3.2, equipped(), false)
    } finally {
      preview = null
    }
  }

  return { gallery, growthState, skin, mantle, armor, dyes, tier, radiance, enchant }
}
