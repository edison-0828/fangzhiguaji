const comma = (n) => Math.round(n).toLocaleString('en-US'),
  compact = (n) =>
    n >= 1e8 ? (n / 1e8).toFixed(1) + '亿' : n >= 1e5 ? (n / 1e4).toFixed(1) + '万' : comma(n)
function timeText(seconds) {
  return [seconds / 3600, (seconds / 60) % 60, seconds % 60]
    .map((n) => String(Math.floor(n)).padStart(2, '0'))
    .join(':')
}
export { comma, compact, timeText }
