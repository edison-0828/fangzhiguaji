import test from 'node:test'
import {
  windingUp,
  covered,
  waitForCombo,
  heavyNext,
  incomingDamage,
} from '../src/combat/timing.js'
import { failureAdvice } from '../src/ui/report.js'
test('攻击次数决定重击，冰冻只延后预警，护盾须覆盖命中帧', () => {
  const m = { b: true, h: 900, m: 1000, strikes: 0, age: 10, a: 0.6 }
  assert.equal(heavyNext(m), false)
  assert.equal(incomingDamage(m, 1, 0, 0), 245)
  m.strikes++
  assert.ok(windingUp(m))
  assert.equal(incomingDamage(m, 1, 0, 0), 930)
  assert.ok(covered(m, 0.7) && !covered(m, 0.6))
  m.a += 1.8
  assert.ok(heavyNext(m) && !windingUp(m))
  m.strikes++
  assert.equal(incomingDamage(m, 1, 0, 0), 480)
})
test('流派短暂等待连击，火种到期、低血或致命攻击时不等', () => {
  const m = { a: 0.5, burn: 1, fire: 0.5, embers: 2, shock: 2, chargedFor: 1 }
  const wait = (id, skill, life = 1, safe = true) =>
    waitForCombo(id, skill, m, 0.35, 1, life, 0, safe)
  assert.ok(wait(1, 3) && wait(3, 0) && wait(4, 4) && wait(5, 6, 0.6))
  m.fire = 0.1
  m.chargedFor = 0.1
  assert.ok(!wait(1, 3) && !wait(4, 4) && !wait(5, 6, 0.49) && !wait(5, 6, 0.6, false))
})
test('失败建议区分守护未装、手动、冷却和超时', () => {
  const r = {
    stats: { heavy: 3, heavyBlocked: 1, taken: 1600, heavyTaken: 1300 },
    reason: '首领重击致命',
  }
  const p = { a: [], rules: [0, 0, 5] }
  assert.match(failureAdvice(r, p, true, 0), /装入森之守护/)
  p.a.push(2)
  assert.match(failureAdvice(r, p, false, 0), /手动点/)
  assert.match(failureAdvice(r, p, true, 0), /冷却/)
  assert.match(
    failureAdvice({ ...r, reason: '时间耗尽', remaining: 601 }, p, true, 4),
    /每秒约差 11/,
  )
})
import assert from 'node:assert/strict'
import {
  createEvents,
  createReport,
  recordDamage,
  summarize,
  hitTarget,
} from '../src/combat/events.js'

test('效果不能重入，独立限制深度和每条事件链的触发总数', () => {
  const calls = []
  const rule = (name) => ({
    run: () => {
      calls.push(name)
      bus.emit(name, null, 1)
    },
  })
  const a = rule('a'),
    b = rule('b'),
    c = rule('c')
  const bus = createEvents({ a: [a, b, c], b: [c], c: [a] }, { depthLimit: 2, chainLimit: 3 })
  bus.emit('a', null, 1)
  assert.deepEqual(calls, ['a', 'b', 'c'])
  const repeated = () => calls.push('x')
  const batch = createEvents(
    { attack: Array.from({ length: 5 }, () => ({ run: repeated })) },
    { chainLimit: 2 },
  )
  batch.emit('attack', {}, 2)
  batch.emit('attack', {}, 3)
  assert.equal(calls.filter((v) => v === 'x').length, 4)
})
test('内部冷却按战斗时间计算，次数限制和再战重置', () => {
  let n = 0
  const bus = createEvents({ low: [{ run: () => n++, cooldown: 6, limit: 2 }] })
  for (const time of [0, 1, 5, 6, 14]) bus.emit('low', {}, time)
  assert.equal(n, 2)
  bus.reset()
  bus.emit('low', {}, 14)
  assert.equal(n, 3)
})
test('硬化后按实际生命扣除计伤害，过量伤害不抬高秒伤和占比', () => {
  const r = createReport(),
    boss = { h: 100 }
  assert.equal(summarize(r, 0).critRate, 0)
  recordDamage(r, '普攻', hitTarget(boss, 100, true), true)
  recordDamage(r, '感电', hitTarget(boss, 500, false), false)
  const out = summarize(r, 2)
  assert.equal(out.dps, 50)
  assert.equal(out.criticalDamage, 55)
  assert.deepEqual(
    out.breakdown.map((b) => b.percent),
    [55, 45],
  )
  assert.equal(boss.h, 0)
})

import {
  counter,
  addEmbers,
  detonate,
  activeBuild,
  builds,
  trialPage,
} from '../src/skills/builds.js'
test('引爆需要灼烧，最多三层，不重复消费。反击按战意提高并封顶', () => {
  const mob = { burn: 0, h: 10 }
  addEmbers(mob, 2)
  addEmbers(mob, 2)
  assert.equal(mob.embers, 3)
  assert.equal(detonate(mob, 100), 0)
  mob.burn = 2
  assert.equal(detonate(mob, 100), 255)
  assert.equal(detonate(mob, 100), 0)
  const state = {}
  assert.deepEqual(
    [1, 2, 3, 4].map(() => counter(state, 100)),
    [200, 260, 320, 320],
  )
})
test('六条流派均要求职业与全部核心技能匹配，试用位不污染模板', () => {
  for (const b of builds) {
    const page = trialPage(b)
    assert.equal(activeBuild(b.mode, page), b)
    assert.equal(activeBuild((b.mode + 1) % 3, page), null)
    for (const id of b.core) {
      const copy = trialPage(b)
      const list = id < 8 ? copy.a : copy.p
      list.splice(list.indexOf(id), 1)
      assert.equal(activeBuild(b.mode, copy), null)
    }
    assert.deepEqual(trialPage(b), page)
  }
})
