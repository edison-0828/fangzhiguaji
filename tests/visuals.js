import test from 'node:test'
import assert from 'node:assert/strict'
import { placeLabel } from '../src/render/label-layout.js'

for (const boss of [false, true]) {
  test((boss ? '首领' : '双目标') + '连击、治疗、暴击和格挡文字保持间距', () => {
    const reserved = [{ x: 72, y: 178, width: 54, height: 9 }]
    for (const [x, width, height] of [
      [250, 105, 40],
      [350, 66, 32],
      [255, 66, 32],
      [42, 58, 29],
      [260, 50, 32],
      [110, 66, 29],
      [384, 50, 32],
      [200, 64, 32],
    ]) {
      const box = placeLabel({ x, y: boss ? 169 : 195 }, width, height, reserved, boss)
      assert.ok(box)
      assert.ok(box.x >= 5 && box.x + width <= 395 && box.y >= (boss ? 113 : 78))
      for (const r of reserved)
        assert.ok(
          box.x + width <= r.x ||
            r.x + r.width <= box.x ||
            box.y + height <= r.y ||
            r.y + r.height <= box.y,
        )
      reserved.push(box)
    }
  })
}
