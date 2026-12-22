// All bounds are in 400 x 400 logical pixels. Reserve the whole rise, not just
// the first frame: a fading critical must not cross a newer, smaller number.
export function placeLabel(anchor, width, height, reserved, boss) {
  const top = boss ? 113 : 78
  const left = 5,
    right = 395 - width
  const x0 = Math.max(left, Math.min(right, Math.round(anchor.x - width / 2)))
  const y0 = Math.min(boss ? 180 : 196, anchor.y)
  const rows = boss ? [195, 153, 237] : [199, 157, 115]
  const fits = (x, y) =>
    reserved.every(
      (r) =>
        x + width + 3 <= r.x ||
        x >= r.x + r.width + 3 ||
        y + height + 2 <= r.y ||
        y >= r.y + r.height + 2,
    )
  let best,
    score = Infinity
  for (const bottom of rows) {
    const y = Math.max(top, bottom - height)
    for (const x of [
      x0,
      left,
      right,
      ...reserved.flatMap((r) => [r.x - width - 4, r.x + r.width + 4]),
    ]) {
      const distance = Math.abs(x - x0) + Math.abs(bottom - y0) * 1.25 + (bottom > 200 ? 125 : 0)
      if (x < left || x > right || distance >= score || !fits(x, y)) continue
      best = { x, y, width, height }
      score = distance
    }
  }
  return best
}
