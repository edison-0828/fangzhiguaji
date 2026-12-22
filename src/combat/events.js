// Rules are synchronous. Cooldowns use combat seconds, not wall time.
// Never throttle core damage, death or reward settlement.
export function createEvents(rules, { depthLimit = 4, chainLimit = 12 } = {}) {
  const active = new Set(),
    uses = new Map()
  let depth = 0,
    chain = 0
  function emit(type, data, now) {
    if (depth >= depthLimit) return
    if (!depth) chain = 0
    depth++
    try {
      for (const rule of rules[type] ?? []) {
        if (chain >= chainLimit) break
        if (active.has(rule) || (rule.when && !rule.when(data))) continue
        const state = uses.get(rule) ?? { ready: 0, count: 0 }
        if (now < state.ready || state.count >= (rule.limit ?? Infinity)) continue
        state.ready = now + (rule.cooldown ?? 0)
        state.count++
        uses.set(rule, state)
        active.add(rule)
        chain++
        try {
          rule.run(data)
        } finally {
          active.delete(rule)
        }
      }
    } finally {
      depth--
    }
  }
  return { emit, reset: () => uses.clear() }
}

export function createReport() {
  return {
    damage: 0,
    sources: {},
    healing: 0,
    taken: 0,
    blocked: 0,
    heavy: 0,
    heavyBlocked: 0,
    heavyTaken: 0,
    criticalDamage: 0,
    events: {},
    enemyHealing: 0,
  }
}
export function recordDamage(report, source, amount, critical) {
  report.damage += amount
  report.sources[source] = (report.sources[source] ?? 0) + amount
  if (critical) report.criticalDamage += amount
}
export function summarize(report, seconds) {
  const { damage, events } = report
  return {
    ...report,
    events: { ...events },
    sources: { ...report.sources },
    dps: seconds > 0 ? Math.round(damage / seconds) : 0,
    critRate: events.attack ? Math.round((100 * (events.crit || 0)) / events.attack) : 0,
    breakdown: Object.entries(report.sources)
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({
        name,
        value,
        percent: damage ? +((100 * value) / damage).toFixed(1) : 0,
      })),
  }
}
export function hitTarget(m, amount, hardened) {
  const actual = Math.min(m.h, Math.max(0, Math.round(amount * (hardened ? 0.55 : 1))))
  m.h -= actual
  return actual
}
