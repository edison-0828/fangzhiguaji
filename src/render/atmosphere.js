import { C } from '../ui/dom.js'
import { reduceFX } from '../combat/motion.js'
import { runtime } from '../core/session.js'

// Distant light, suspended motes and fast near-camera particles use separate speeds.
const tones = [
  ['#073342', '#fff6b3', '#c5ff6b', '#ffc75a'],
  ['#071c37', '#79efff', '#6fe6ff', '#fed195'],
  ['#1c1245', '#cda3ff', '#70ffff', '#ce90ff'],
  ['#310f28', '#ff9946', '#ff5d16', '#ffde6c'],
  ['#0b2559', '#b4eeff', '#ade7ff', '#ffffff'],
]
const mod = (v, n) => ((v % n) + n) % n
const layerCache = new Map()
export function mist(z, d) {
  const [shade, light] = tones[z]
  let fog = layerCache.get(z)
  if (!fog) {
    fog = C.createLinearGradient(0, 64, 0, 312)
    fog.addColorStop(0, shade + '00')
    fog.addColorStop(0.42, shade + '42')
    fog.addColorStop(0.78, light + '26')
    fog.addColorStop(1, shade + '55')
    layerCache.set(z, fog)
  }
  C.fillStyle = fog
  C.fillRect(-6, 56, 412, 257)
  if (z === 3) return
  C.save()
  const shift = mod(d * 0.085, 550)
  for (let i = 0; i < 7; i++) {
    let x = mod(i * 171 - shift, 550) - 40,
      w = [21, 5, 7, 43, 2, 12, 5][i]
    C.fillStyle = light
    C.globalAlpha = (i % 2 ? 0.055 : 0.085) * (z === 0 ? 1 : 0.65)
    C.beginPath()
    C.moveTo(x, 0)
    C.lineTo(x + w, 0)
    C.lineTo(x + w * 2 - 116, 300)
    C.lineTo(x - 135, 300)
    C.fill()
  }
  C.restore()
}
export function lightStage(z, road) {
  const t = runtime.t,
    rain = !z && t % 100 > 72
  const [shade, , spark] = tones[z]
  const dusk = (1 - Math.cos(t * 0.033)) * 0.22 + (rain ? 0.16 : 0)
  C.fillStyle = 'rgba(12,19,67,' + dusk + ')'
  C.fillRect(-6, -6, 412, 412)
  const g = C.createLinearGradient(0, 118, 0, 342)
  g.addColorStop(0, shade + '00')
  g.addColorStop(0.66, shade + (z === 0 ? '4c' : '37'))
  g.addColorStop(0.8, shade + '50')
  g.addColorStop(0.89, shade + '00')
  g.addColorStop(1, shade + '22')
  C.fillStyle = g
  C.fillRect(-6, 100, 412, 310)
  if (reduceFX.matches) return
  if (!z) {
    for (let i = 0; i < 24; i++) {
      const x = Math.round(mod(i * 73 - road * 0.34 + 9 * Math.sin(t + i), 420) - 10)
      const y = Math.round(mod(i * 37 + t * 10, 327))
      C.fillStyle = i % 3 ? spark + 'b8' : '#fff7aa'
      C.fillRect(x, y, 2, 2)
      if (rain) {
        C.fillStyle = '#d5eeff90'
        C.fillRect(x, mod(i * 71 + t * 310, 400), 1, 12)
      }
    }
  }
}
export function foreground(z, road) {
  const [shade, , color, bright] = tones[z]
  const rim = C.createLinearGradient(0, 340, 0, 400)
  rim.addColorStop(0, shade + '00')
  rim.addColorStop(1, shade + '9c')
  C.fillStyle = rim
  C.fillRect(-5, 340, 410, 66)
  if (reduceFX.matches) return
  const t = runtime.t
  C.save()
  for (let i = 0; i < 13; i++) {
    const u = mod(i * 0.377 + t * (z === 4 ? 0.31 : 0.22), 1)
    const x = Math.round(
      mod(i * 157 - road * (1.11 + (i % 3) * 0.12) + Math.sin(i + t * 2) * 10, 440) - 20,
    )
    const y = Math.round(402 - (z === 3 ? u : 1 - u) * 68)
    C.globalAlpha = 0.85 * Math.sin(Math.PI * u)
    C.fillStyle = i % 3 ? color : bright
    if (z === 0) {
      C.fillRect(x, y, 6, 2)
      C.fillRect(x + 3, y - 2, 5, 2)
      C.fillStyle = '#eafe96'
      C.fillRect(x + 3, y, 2, 2)
    } else {
      C.fillRect(x, y, 3, z === 3 ? 6 : 3)
      if (i % 2 === 0) {
        C.fillStyle = bright
        C.fillRect(x - 2, y + 1, 7, 1)
        C.fillRect(x + 1, y - 2, 1, 7)
      }
    }
  }
  C.restore()
}
