import { grove } from '../render/bosses.js'
import { result } from '../combat/encounter.js'
import { queueBar } from '../render/battle.js'
import { paintFoe } from '../render/effects.js'
import { C } from '../ui/dom.js'
import { updateScene, paintMap } from './map.js'
import { headshots, area } from './model.js'
import { mapState, runtime } from '../core/session.js'
import assetmonsters from '../../assets/monsters.png'
const monsters = [
  [
    [86, 134, 184, 136],
    [386, 71, 270, 202],
    [778, 1, 401, 272],
  ],
  [
    [91, 403, 152, 147],
    [332, 359, 346, 221],
    [775, 281, 437, 299],
  ],
  [
    [47, 700, 224, 152],
    [333, 678, 332, 201],
    [727, 585, 483, 295],
  ],
  [
    [60, 1026, 162, 162],
    [299, 959, 306, 248],
    [649, 894, 569, 315],
  ],
]
async function monstersReady() {
  let img = new Image()
  img.src = assetmonsters
  await img.decode()
  let a = document.createElement('canvas')
  a.width = a.height = 1254
  let c = a.getContext('2d')
  c.drawImage(img, 0, 0, 1254, 1254)
  let raw = c.getImageData(0, 0, 1254, 1254),
    p = raw.data
  for (let i = 0; i < p.length; i += 4)
    if (p[i] > 115 && p[i + 2] > 120 && p[i + 1] < 45 && Math.abs(p[i] - p[i + 2]) < 64)
      p[i + 3] = 0
  c.putImageData(raw, 0, 0)
  mapState.landSheet = a
  monsters.forEach((row, z) => {
    let [x, y, w, h] = row[2],
      f = document.createElement('canvas')
    f.width = f.height = 128
    f.getContext('2d').drawImage(a, x, y, w, h, 0, 64 - (64 * h) / w, 128, (128 * h) / w)
    headshots[z + 1] = f.toDataURL()
  })
  updateScene()
  if (runtime.page === 9) paintMap()
}
function regionalUnit(k, x, v) {
  let boss = k === 8,
    big = k < 6,
    r = monsters[area() - 1][boss ? 2 : big ? 1 : 0],
    w = boss ? 192 : big ? 117 : 66,
    h = (w * r[3]) / r[2],
    y = 322
  C.fillStyle = '#0e0c2099'
  C.beginPath()
  C.ellipse(x, y, w * 0.36, 6, 0, 0, 7)
  C.fill()
  let bob = Math.round(Math.sin(runtime.t * (big ? 4 : 6)) * 2)
  if (!big && area() > 1 && !boss) bob = 16 + bob * 2
  let floorY = y - bob
  C.save()
  if (!boss) {
    let stride = Math.sin(runtime.t * (big ? 8 : 6))
    C.translate(x, floorY)
    C.rotate(stride * (big ? 0.034 : 0.072))
    paintFoe(mapState.landSheet, r, -w / 2, -h, w, h)
  } else paintFoe(mapState.landSheet, r, x - w / 2, floorY - h, w, h)
  C.restore()
  if (!boss && v > 0) {
    queueBar(x, y - h - 18, v, false)
  }
}
function bossStatus() {
  if (result || !runtime.e.b) return ''
  if (!area()) {
    if (runtime.e.age < 1.04) return '✦ 紫冠树王 · 破土降临 ✦'
    if (runtime.e.age + runtime.e.a > 4 && runtime.e.a <= 1.45)
      return (
        '树根重击　' +
        runtime.e.a.toFixed(1) +
        ' 秒' +
        (runtime.shield >= runtime.e.a ? '　护盾生效' : '　注意防护')
      )
    if (runtime.e.h < runtime.e.m * 0.35) return '✦ 紫冠树王 · 残血 ✦'
    return ''
  }
  return grove.alertText(runtime.e, area())
}
export { bossStatus, monsters, regionalUnit, monstersReady }
