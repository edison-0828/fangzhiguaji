import { stylesBySource } from '../ui/insignia.js'
import { equippedBase, pieces } from '../equipment/items.js'
import { s } from '../core/save.js'
import { runtime, encounter } from '../core/session.js'
import { atk, max } from '../character/stats.js'
import { addEmbers, detonate, counter } from '../skills/builds.js'
import { pass, eff, fireRatio, currentBuild } from '../skills/model.js'
import { home } from '../camp/model.js'
import { createEvents, createReport } from './events.js'
import { damage, pop, mobs } from './encounter.js'

export function heal(value, x, y) {
  const amount = Math.min(Math.max(0, max() - s.hp), value)
  s.hp += amount
  if (runtime.e.b) encounter.report.healing += amount
  if (amount && x != null) pop('+' + amount, x, y, '#91ffb4')
  return amount
}
function ignite(m, ticks) {
  m.burn = ticks
  m.fire = 0.8
}
function charge(m, amount = 1) {
  if (!m.h || !m.shock) return
  m.shock += amount
  if (m.shock < 3) return
  m.shock = m.chargedFor = 0
  trigger('full', { m })
}
const reflect = {
  when: () => s.mode === 2 && s.hp > 0,
  run: ({ m }) => damage(150, '#aaffba', m, '反伤'),
}
function proc(m, source, ratio, drain = 0) {
  if (!m.h) return
  pop(source, Math.min(m.x, 315), 138, stylesBySource[source][0])
  trigger('link', { m })
  damage(Math.round(atk() * ratio), stylesBySource[source][0], m, source, false, drain)
}
const thunder = {
  cooldown: 0.5,
  when: ({ m }) => m.h && currentBuild()?.id === 4,
  run: ({ m }) => proc(m, '落雷', 0.9),
}
const shatter = {
  when: ({ m }) => m.h && m.frozen > 0 && currentBuild()?.id === 6,
  run: ({ m }) => {
    for (const target of mobs) {
      if (!target.h || !target.frozen) continue
      target.frozen = 0
      proc(target, '碎裂', 3)
    }
  },
}
const bus = createEvents({
  slash: [shatter],
  claw: [
    {
      when: () => currentBuild()?.id === 5,
      run: ({ m, low }) => proc(m, '狂袭', low ? 2.4 : 1.2, pieces(5) >= 4 ? 0.5 : 0.3),
    },
  ],
  attack: [
    shatter,
    {
      when: ({ m }) => m.h && encounter.slashes > 0 && currentBuild()?.id === 3,
      run: ({ m }) => {
        encounter.slashes--
        proc(m, '连斩', 0.6)
        const other = mobs.find((t) => t !== m && t.h)
        if (other) proc(other, '连斩', 0.3)
      },
    },
    { when: ({ m }) => m.h && currentBuild()?.id === 1, run: ({ m }) => addEmbers(m, 1) },
    { when: ({ m }) => m.h && s.mode === 1 && !m.burn, run: ({ m }) => ignite(m, 3) },
    { when: ({ critical }) => !critical, run: ({ m }) => charge(m) },
  ],
  crit: [thunder, { run: ({ m }) => charge(m, 2) }],

  cast: [
    {
      run: ({ id, path, targets }) => {
        if (id === 0 && currentBuild()?.id === 3) encounter.slashes = pieces(3) >= 4 ? 4 : 3
        if (id === 2) runtime.shield = path === 1 ? 4 : 2.8
        for (const m of targets) {
          if (!m.h) continue
          if (id === 1) {
            ignite(m, path === 2 ? 8 : 5)
            if (currentBuild()?.id === 1) addEmbers(m, 2)
          }
          if (id === 4) {
            m.chargedFor = 5
            m.shock = pieces(4) >= 4 ? 2 : 1
          }
          if (id === 5) {
            const duration = (path === 1 ? 1.8 : 0.8) + (pieces(6) >= 4 ? 0.5 : 0)
            m.a += duration
            m.frozen += duration
          }
        }
      },
    },
  ],
  full: [
    thunder,
    {
      when: ({ m }) => m.h,
      run: ({ m }) => {
        pop('感电放电', Math.min(m.x, 315), 139, '#c4baff')
        damage(Math.round(atk() * 0.8), '#bf99ff', m, '感电')
      },
    },
  ],
  kill: [{ run: () => heal(185 + (home.buddy === 1 ? 50 : 0) + (pass(12) ? eff(12) : 0)) }],
  hurt: [reflect],
  verdict: [
    {
      when: ({ m }) => m.h && m.burn && m.embers && currentBuild()?.id === 1,
      run: ({ m }) => {
        const stacks = m.embers
        const n = detonate(m, atk())
        pop('引爆 ×' + stacks, Math.min(315, m.x), 132, stylesBySource.引爆[0])
        trigger('burst', { m })
        damage(n, stylesBySource.引爆[0], m, '引爆')
      },
    },
  ],
  block: [
    {
      run: () => {
        const recovery = (equippedBase(14) ? 100 : 0) + (pieces(2) >= 4 ? 120 : 0)
        if (recovery) heal(recovery, 60, 148)
        if (equippedBase('zone1')) runtime.shield += 0.4
      },
    },
    reflect,
    {
      cooldown: 0.5,
      when: ({ m }) => m.h && currentBuild()?.id === 2,
      run: ({ m }) => {
        const n = counter(encounter, atk())
        pop('反击 ×' + encounter.resolve, Math.min(315, m.x), 132, stylesBySource.反击[0])
        trigger('counter', { m })
        damage(n, stylesBySource.反击[0], m, '反击')
      },
    },
  ],
  low: [{ cooldown: 6, limit: 3, run: () => pop('生命危急', 86, 132, '#ff8080') }],
})
export function resetInactiveBuild() {
  const mode = currentBuild()?.id
  if (mode !== 3) encounter.slashes = 0
  if (mode !== 2) encounter.resolve = 0
  if (mode !== 1) for (const m of mobs) m.embers = 0
}
export function startCombat(boss) {
  bus.reset()
  encounter.slashes = 0
  encounter.resolve = 0
  encounter.report = boss ? createReport() : null
  encounter.cause = ''
}
export function trigger(type, data) {
  const counts = encounter.report?.events
  // A follow-up hit can finish the boss before crit listeners run.
  if (counts && type !== 'crit') counts[type] = (counts[type] || 0) + 1
  if (counts && type === 'attack' && data.critical) counts.crit = (counts.crit || 0) + 1
  bus.emit(type, data, runtime.t)
}
export function tickStatus(m, d) {
  if (m.frozen > 0) m.frozen = Math.max(0, m.frozen - d)
  if (m.shock && (m.chargedFor -= d) <= 0) m.shock = m.chargedFor = 0
  if (m.burn > 0 && (m.fire -= d) <= 0) {
    m.burn--
    if (!m.burn) m.embers = 0
    m.fire = 0.8
    damage(
      Math.round((atk() * fireRatio()) / 100),
      '#ff9349',
      m,
      '灼烧',
      false,
      s.mode === 1 ? 0.04 : 0,
    )
  }
}
