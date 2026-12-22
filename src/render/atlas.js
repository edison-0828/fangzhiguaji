import { C } from '../ui/dom.js'
import { runtime } from '../core/session.js'
import { updateScene, paintMap } from '../world/map.js'
import { headshots } from '../world/model.js'
import assetextras from '../../assets/extras.png'
const rects = [
  [46, 90, 339, 254],
  [454, 46, 246, 299],
  [848, 117, 389, 222],
  [62, 451, 291, 288],
  [451, 453, 300, 286],
  [796, 465, 421, 273],
  [78, 971, 195, 182],
  [428, 940, 218, 211],
  [739, 792, 488, 363],
]
let atlas = document.createElement('canvas')
atlas.width = atlas.height = 1254
let extra = document.createElement('canvas'),
  source = new Image()
source.src = assetextras
async function keyArt() {
  await source.decode()
  extra.width = extra.height = 1254
  let c = extra.getContext('2d')
  c.drawImage(source, 0, 0, 1254, 1254)
  let im = c.getImageData(0, 0, 1254, 1254),
    p = im.data
  for (let i = 0; i < p.length; i += 4)
    if (p[i] > 130 && p[i + 2] > 130 && p[i + 1] < 52 && Math.abs(p[i] - p[i + 2]) < 72)
      p[i + 3] = 0
  c.putImageData(im, 0, 0)
  let head = document.createElement('canvas')
  head.width = head.height = 96
  head.getContext('2d').drawImage(extra, 945, 339, 300, 265, 0, 0, 96, 96)
  headshots[0] = head.toDataURL()
  updateScene()
  if (runtime.page === 9) paintMap()
}
function art(i, x, y, w) {
  C.drawImage(
    extra,
    Math.round((i % 4) * 313.5),
    Math.round(Math.floor(i / 4) * 313.5),
    313,
    313,
    x - w / 2,
    y - w / 2,
    w,
    w,
  )
}
export { extra, atlas, rects, art, keyArt }
