import { payout } from '../core/balance.js'
// Shared math for previews and settlement. Neither function mutates the save.
export function requiredXp(level) {
  const offset = level - 28
  return 1200 + offset * 1300 + offset ** 2 * 300 + Math.max(0, offset - 10) ** 2 * 1200
}
export function afterClaim({ lv, xp, ex }) {
  let remaining = xp + ex
  while (remaining >= requiredXp(lv)) {
    remaining -= requiredXp(lv)
    lv++
  }
  return { lv, xp: remaining, need: requiredXp(lv) }
}
export function idleReward(seconds, stage, camp) {
  const kills = Math.floor(Math.min(43200, Math.max(0, seconds)) * 0.16 * (1 + camp * 0.1))
  const unit = payout(stage)
  return { gold: kills * unit.gold, xp: kills * unit.xp }
}

// A result sheet freezes combat. Only award newly elapsed time, without spawning loot or kills.
export function accrueRest(account, rest, delta) {
  if (delta <= 0 || rest.seconds >= 43200) return
  const before = rest.seconds
  rest.seconds = Math.min(43200, before + delta)
  const seconds = Math.floor(rest.seconds)
  if (seconds === Math.floor(before)) return
  const amount = idleReward(seconds, account.stage, account.camp)
  account.time += seconds - Math.floor(before)
  account.bank += amount.gold - rest.gold
  account.ex += amount.xp - rest.xp
  Object.assign(rest, amount)
}
