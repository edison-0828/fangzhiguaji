import test from 'node:test'
import assert from 'node:assert/strict'
import { premium, rollTraits, tierBonus, gearMultiplier } from '../src/equipment/traits.js'
import { builds, activeBuild } from '../src/skills/builds.js'
test('各品质随机词条数量正确、类型不重复、史诗首条满值', () => {
  for (const [q, n] of [1, 2, 3, 3, 4].entries()) {
    for (const r of [0, 0.2, 0.4, 0.6, 0.75, 0.9999]) {
      const list = rollTraits(q, () => r)
      assert.equal(list.length, n)
      assert.equal(new Set(list.map((t) => t[0])).size, n)
      for (const [i, v] of list) assert.ok(v > 0 && v <= [12, 120, 3, 3, 1, 1][i])
    }
  }
  assert.deepEqual(rollTraits(3, () => 0)[0], [0, 10])
})
test('2、4、6 件套按穿戴数量生效，专属特效仅强化对应伤害', () => {
  for (const n of [0, 1, 2, 3, 4, 5, 6, 7, 8]) {
    for (const [i, id, v] of [
      [0, 1, 12],
      [5, 2, 3],
      [3, 3, 6],
      [2, 4, 5],
      [4, 5, 3],
      [1, 6, 180],
    ])
      assert.equal(tierBonus(i, n, id), n >= 2 ? v : 0)
    for (const b of builds) {
      const gear = Array.from({ length: n }, (_, i) => i + 19)
      const copies = Object.fromEntries(gear.map((i) => [i, { base: 0, set: b.id }]))
      assert.equal(gearMultiplier(b.source, gear, copies), n >= 6 ? 1.5 : 1)
      assert.equal(gearMultiplier(builds[b.id % 6].source, gear, copies), 1)
      if (b.id === 3 && n === 6) {
        copies[19].base = 4
        assert.equal(gearMultiplier('连斩', gear, copies), 1.5 * 1.3)
      }
    }
  }
})
test('双流派同时满足时按核心主动技能槽位判定', () => {
  const p = [10, 11, 13]
  assert.equal(activeBuild(2, { a: [5, 2, 0, 1], p }).id, 6)
  assert.equal(activeBuild(2, { a: [2, 5, 0, 1], p }).id, 2)
})

test('极品排除固定值与史诗保底，灼烧增伤和焚城叠乘', () => {
  assert.equal(
    premium(3, [
      [0, 10],
      [1, 100],
      [4, 1],
    ]),
    false,
  )
  assert.equal(
    premium(3, [
      [0, 10],
      [1, 100],
      [2, 2],
    ]),
    true,
  )
  assert.equal(
    premium(4, [
      [0, 12],
      [1, 120],
      [4, 1],
      [5, 1],
    ]),
    true,
  )
  const items = [19, 20, 21, 22],
    copies = Object.fromEntries(items.map((j) => [j, { set: 1, base: j === 19 ? 'zone3' : 0 }]))
  assert.equal(gearMultiplier('灼烧', items, copies), 1.5)
  assert.equal(gearMultiplier('灼烧', items.slice(0, 3), copies), 1.25)
})
