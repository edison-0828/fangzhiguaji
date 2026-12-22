import { tc, villageTime } from './model.js'
import { visit } from './view.js'
import { D } from '../ui/dom.js'
import { campState, runtime } from '../core/session.js'
import assetvillagers from '../../assets/villagers.png'
let loadingTown = false
async function loadWalkers() {
  if (loadingTown) return
  loadingTown = true
  let image = new Image()
  image.src = assetvillagers
  await image.decode()
  let a = document.createElement('canvas')
  a.width = a.height = 1254
  let c = a.getContext('2d')
  c.drawImage(image, 0, 0, 1254, 1254)
  let raw = c.getImageData(0, 0, 1254, 1254),
    p = raw.data
  for (let i = 0; i < p.length; i += 4)
    if (p[i] > 110 && p[i + 2] > 110 && p[i + 1] < 60 && Math.abs(p[i] - p[i + 2]) < 80)
      p[i + 3] = 0
  c.putImageData(raw, 0, 0)
  campState.folks = a
  campState.portraits = [2, 1, 3].map((i) => {
    let face = document.createElement('canvas')
    face.width = face.height = 100
    face.getContext('2d').drawImage(a, 0, i * 313.5, 312, 312, 0, 0, 100, 100)
    return face.toDataURL()
  })
  if (runtime.page === 4 && D.open && campState.building === 5) visit(5)
}
function drawTown() {
  let c = tc,
    u = campState.townTime,
    night = (1 - Math.cos(villageTime() * Math.PI * 2)) * 0.255
  c.setTransform(2, 0, 0, 2, 0, 0)
  c.clearRect(0, 0, 400, 600)
  c.imageSmoothingEnabled = false
  c.fillStyle = 'rgba(9,18,82,' + night + ')'
  c.fillRect(0, 0, 400, 600)
  function glow(x, y, r, color) {
    let g = c.createRadialGradient(x, y, 0, x, y, r)
    g.addColorStop(0, color)
    g.addColorStop(1, 'transparent')
    c.fillStyle = g
    c.fillRect(x - r, y - r, 2 * r, 2 * r)
  }
  c.globalCompositeOperation = 'destination-out'
  for (let [x, y] of [
    [73, 285],
    [200, 322],
    [45, 457],
    [300, 466],
    [359, 269],
    [292, 147],
    [95, 105],
    [128, 155],
    [329, 171],
    [88, 468],
    [375, 452],
    [252, 461],
    [326, 269],
    [85, 429],
    [344, 467],
  ])
    glow(x, y, 36 + Math.sin(u * 8 + x) * 4, '#ffffffff')
  c.globalCompositeOperation = 'lighter'
  for (let [x, y] of [
    [73, 286],
    [200, 321],
    [45, 457],
    [300, 466],
    [359, 269],
    [292, 147],
    [95, 105],
  ])
    glow(x, y, 29 + Math.sin(u * 8 + x) * 4, 'rgba(255,133,37,' + (0.1 + night * 0.38) + ')')
  glow(127, 149, 18 + Math.sin(u * 4) * 6, '#40caff85')
  glow(329, 173, 15 + Math.sin(u * 3) * 5, '#65dfff85')
  c.globalCompositeOperation = 'source-over'
  for (let j = 0; j < 19; j++) {
    let v = (u * 1.6 + j * 0.16) % 1
    c.fillStyle = ['#ffe43a', '#ff8f1b', '#fff099'][j % 3]
    c.globalAlpha = 1 - v
    c.fillRect(Math.round(199 + Math.sin(u * 5 + j) * (9 - v * 6)), Math.round(329 - v * 32), 3, 6)
  }
  for (let j = 0; j < 10; j++) {
    let v = (u * 0.27 + j * 0.1) % 1
    c.globalAlpha = (1 - v) * 0.5
    c.fillStyle = '#e3dbca'
    c.fillRect(36 + v * 18 + Math.sin(j + u) * 5, 210 - v * 39, 7 + v * 9, 5 + v * 7)
  }
  for (let j = 0; j < 55; j++) {
    c.globalAlpha = (0.25 + night) * (0.6 + 0.4 * Math.sin(u * 2 + j))
    c.fillStyle = '#ffed85'
    c.fillRect(
      (j * 77 + Math.sin(u + j) * 9) % 400,
      78 + ((j * 91 - ((u * 8) % 500) + 500) % 500),
      2,
      2,
    )
  }
  c.globalAlpha = 1
  function walk(id, start, end, y, size, period, offset, bend) {
    if (!campState.folks) return
    let phase = (u / period + offset) % 2,
      dir = phase < 1 ? 1 : -1,
      v = dir > 0 ? phase : 2 - phase,
      x = start + (end - start) * v
    y += bend * Math.sin(v * Math.PI)
    let frame = Math.floor(u * 7) % 4
    c.save()
    c.translate(Math.round(x), Math.round(y))
    c.scale(dir, 1)
    c.fillStyle = '#28161170'
    c.beginPath()
    c.ellipse(0, 0, size * 0.26, size * 0.06, 0, 0, Math.PI * 2)
    c.fill()
    c.drawImage(
      campState.folks,
      Math.round(frame * 313.5),
      Math.round(id * 313.5),
      313,
      313,
      -size * 0.5,
      -size * (id === 1 ? 0.74 : 0.9),
      size,
      size,
    )
    c.restore()
  }
  walk(0, 125, 267, 207, 38, 8, 0.3, 76)
  walk(2, 132, 272, 501, 40, 9, 0.58, 17)
  walk(1, 138, 265, 322, 32, 7, 0.8, 32)
  walk(3, 67, 134, 314, 33, 7, 0.82, 7)
}

export { loadWalkers, drawTown }
