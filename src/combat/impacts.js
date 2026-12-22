import { D, $ } from '../ui/dom.js'
import { rank, colors } from '../equipment/catalog.js'
import { pop } from './encounter.js'
import { woods } from '../render/scenery.js'
import { strikeAge, sat, swing, ease, reduceFX } from './motion.js'
import { s } from '../core/save.js'
import { encounter, runtime, motion } from '../core/session.js'
function phase() {
  if (encounter.dead > 0 || s.hp <= 0) return '倒地'
  if (runtime.t - encounter.hurt < 0.18) return '受击'
  if (strikeAge() < 0.14) return '命中'
  if (strikeAge() < 0.32) return '收招'
  if (!runtime.wait && runtime.hit < 0.19) return '蓄力'
  return woods.live() ? '奔跑' : '待机'
}
function fighterX() {
  const a = strikeAge()
  const wind = !runtime.wait && !encounter.dead ? sat(1 - runtime.hit / 0.19) : 0
  const smooth = (u) => u * u * (3 - 2 * u)
  let reach = swing
    ? Math.min(108, Math.max(0, swing.x - 165) * [0.66, 0.54, 0.86, 0.32][swing.mode])
    : 0
  if (swing?.spell != null) reach *= [1.85, 0.36, 0, 0, 0.2, 0.04, 2.2, 0.32][swing.spell]
  // Drive the initial impulse with elapsed time, then respect hit stop during recovery.
  const elapsed = swing ? runtime.t - swing.t : 1
  const forward = ease(elapsed / (swing?.mode === 2 ? 0.072 : 0.094))
  const recover = 1 - smooth(sat((a - 0.06) / 0.24))
  const recoil = 1 - ease((runtime.t - encounter.hurt) / 0.22)
  const step = reduceFX.matches ? 0.32 : 1
  return Math.round(
    96 + step * (reach * forward * recover - 6 * Math.sin(Math.PI * wind) - 12 * recoil),
  )
}
function impact(m, n, c, kind, source) {
  const crit = kind === 'sword' && !!swing?.critical
  if (crit) motion.shakeAt = runtime.t
  m.kick = crit ? 17 : kind === 'other' ? 3 : 8
  const tone = c || '#fff4d9',
    y = m.b ? 169 : m.k === 3 ? 197 : 241
  pop(n + (crit ? '!' : ''), Math.min(352, m.x), y, tone)
  runtime.fx.push({
    t: runtime.t,
    impact: true,
    source,
    origin: fighterX(),
    x: m.x - (m.b ? 47 : m.k === 3 ? 26 : 15),
    y: m.b ? 240 : m.k === 3 ? 266 : 290,
    c: tone,
    crit,
    kind,
  })
}
function defeated(m, oldCount) {
  const j = s.bag.length > oldCount ? s.bag[s.bag.length - 1] : null
  m.beam = j != null && rank[j] >= 2 ? colors[rank[j]] : null
  if (m.b || runtime.page !== 2 || D.open || document.hidden || reduceFX.matches) return
  const scene = $('#scene'),
    chest = $('#loot>i')
  if (!chest || !scene.animate) return
  const a = scene.getBoundingClientRect(),
    b = chest.getBoundingClientRect(),
    root = $('article').getBoundingClientRect()
  let x = a.left + (a.width * m.x) / 400,
    y = a.top + a.height * 0.74,
    dx = b.left + b.width * 0.48 - x,
    dy = b.top + b.height * 0.45 - y
  for (let i = 0; i < 3; i++) {
    let coin = document.createElement('span')
    coin.className = 'bounty'
    coin.style.left = x - root.left + 'px'
    coin.style.top = y - root.top + 'px'
    $('article').append(coin)
    let anim = coin.animate(
      [
        { transform: 'translate(0,0) scale(.4)' },
        { transform: 'translate(' + (i * 15 - 28) + 'px,-35px)', offset: 0.24 },
        {
          transform: 'translate(' + dx * 0.48 + 'px,' + dy * 0.15 + 'px) scaleX(.55)',
          offset: 0.57,
        },
        { transform: 'translate(' + dx + 'px,' + dy + 'px) scale(.4)' },
      ],
      { duration: 680 / s.speed, delay: (65 * i) / s.speed, easing: 'ease-in' },
    )
    anim.oncancel = anim.onfinish = () => coin.remove()
  }
}
export { impact, defeated, fighterX, phase }
