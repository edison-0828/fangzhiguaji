import test from 'node:test'
import assert from 'node:assert/strict'
import { idleReward, afterClaim, accrueRest } from '../src/core/yield.js'
test('升级边界与跨级经验预览', () => {
  assert.deepEqual(afterClaim({ lv: 28, xp: 200, ex: 999 }), { lv: 28, xp: 1199, need: 1200 })
  assert.deepEqual(afterClaim({ lv: 28, xp: 200, ex: 1000 }), { lv: 29, xp: 0, need: 2800 })
  assert.deepEqual(afterClaim({ lv: 28, xp: 200, ex: 3801 }), { lv: 30, xp: 1, need: 5000 })
})
test('结算等待与后台时长合并，不重复发放，12 小时封顶', () => {
  const account = { time: 20, bank: 100, ex: 70, stage: 3, camp: 2 }
  const rest = { seconds: 0, gold: 0, xp: 0 }
  for (const part of [0.5, 6, 23.5, 7170]) accrueRest(account, rest, part)
  const reward = idleReward(7200, 3, 2)
  assert.deepEqual(
    [account.time, account.bank, account.ex],
    [7220, 100 + reward.gold, 70 + reward.xp],
  )
  accrueRest(account, rest, 50000)
  accrueRest(account, rest, 50000)
  const cap = idleReward(43200, 3, 2)
  assert.deepEqual([account.time, account.bank, account.ex], [43220, 100 + cap.gold, 70 + cap.xp])
})
import {
  forgeCost,
  oreCost,
  health,
  attackScale,
  payout,
  expandLegacyBag,
} from '../src/core/balance.js'
test('新旧容量和已购买扩容只升级一次', () => {
  for (const capacity of [30, 60, 130]) {
    const account = { capacity }
    expandLegacyBag(account)
    expandLegacyBag(account)
    assert.equal(account.capacity, capacity + 90)
  }
})
test('主线和雪境递增，首领奖励与首关保持一致', () => {
  assert.deepEqual(payout(1, true), { gold: 600, xp: 600 })
  assert.equal(health(1, true), 6200)
  for (let n = 1; n <= 50; n++) {
    assert(health(n + 1, true) > health(n, true))
    assert(health(n + 1, false) > health(n, false))
    assert(attackScale(n + 1) > attackScale(n))
    assert(payout(n + 1, true).gold > payout(n, true).gold)
    assert(forgeCost(n) > forgeCost(n - 1))
    assert(oreCost(n) >= oreCost(n - 1))
  }
  assert(health(16, true) - health(15, true) < health(15, true) - health(14, true))
  assert.deepEqual([oreCost(0), oreCost(3), oreCost(4), oreCost(100)], [8, 8, 11, 56])
})
