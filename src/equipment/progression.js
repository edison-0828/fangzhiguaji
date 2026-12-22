// Equipment appearance thresholds are shared by the forge, preview and combat.
export const suits = [1, 5, 8, 'zone4']
export const levels = [0, 3, 6, 10]
export const titles = ['原铸', '流光', '铭刻', '觉醒']
export const forgeTier = (value) =>
  levels.reduce((best, level, i) => (value >= level ? i : best), 0)
export function forgeMessage(value) {
  const i = forgeTier(value)
  return {
    unlock: i > 0 && levels[i] === value ? ' · 解锁' + titles[i] : '',
    next:
      i + 1 < levels.length
        ? '强化至 +' + levels[i + 1] + ' 解锁' + titles[i + 1]
        : '已解锁觉醒外观',
  }
}
