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
  const a = strikeAge(),
    wind = !runtime.wait && runtime.hit < 0.19 ? sat(1 - runtime.hit / 0.19) : 0
  let reach = swing ? Math.min(118, (swing.x - 165) * [0.66, 0.54, 0.86, 0.32][swing.mode]) : 0
  if (swing?.spell != null) reach = [1.9, 0.36, 0, 0, 0.2, 0.04, 2.4, 0][swing.spell] * reach
  return Math.round(
    96 +
      reach * (1 - ease((a - 0.075) / 0.26)) -
      wind * 7 -
      15 * (1 - sat((runtime.t - encounter.hurt) / 0.24)),
  )
}
function impact(m, n, c, kind) {
  const crit = kind === 'sword' && !!swing?.critical
  if (crit) motion.shakeAt = runtime.t
  m.kick = crit ? 17 : kind === 'other' ? 3 : 8
  const tone = c || '#fff4d9',
    y = m.b ? 169 : m.k === 3 ? 197 : 241
  let lane =
    runtime.fx.filter(
      (f) => f.v != null && (m.b ? f.x > 175 : Math.abs(f.x - m.x) < 46) && runtime.t - f.t < 0.56,
    ).length % 3
  pop(
    n + (crit ? '!' : ''),
    m.b ? [286, 206, 358][lane] : Math.min(m.x, 344) - lane * 4,
    m.b ? 182 + lane * 5 : y - lane * 25,
    tone,
  )
  runtime.fx.push({
    t: runtime.t,
    impact: true,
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
