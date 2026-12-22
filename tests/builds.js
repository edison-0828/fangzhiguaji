import assert from 'node:assert/strict'
export async function checkBuilds(browser, start) {
  const p = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(5000)
  const state = () => p.evaluate(() => JSON.parse(render_game_to_text()))
  const tap = (selector) => p.tap(selector)
  try {
    await p.goto(start, { timeout: 90000 })
    const original = (await state()).book.pages
    assert.deepEqual(
      await p.evaluate(() => {
        panel(3)
        const overflow = []
        for (let i = 0; i < 14; i++) {
          openType(i < 8 ? 0 : 1)
          selectSpell(i)
          const d = document.querySelector('#sDetail')
          if (d.scrollHeight > d.clientHeight + 2) overflow.push(i)
        }
        panel(2)
        return overflow
      }),
      [],
    )
    await tap('footer button:nth-child(4)')
    await tap('#buildButton')
    await tap('.kitTabs [data-mode="1"]')
    await tap('[data-apply="1"]')
    assert.equal((await state()).synergy.name, '灼烧引爆')
    await p.reload({ timeout: 90000 })
    assert.deepEqual((await state()).book.pages.slice(0, 3), original)
    assert.equal((await state()).mode, 1)
    await p.evaluate(() => {
      panel(2)
      s.count = 5
      s.auto = false
      challenge()
      advanceTime(400)
      cast(0)
      advanceTime(370)
    })
    const primed = await state()
    assert.equal(primed.enemy.embers, 3)
    await p.evaluate(() => cast(1))
    const burst = await state()
    assert.equal(burst.combat.events.burst, 1)
    assert.equal(burst.combat.sources['引爆'], 469)
    assert.equal(burst.enemy.embers, 0)
    await p.evaluate(() => {
      s.auto = true
      advanceTime(20000)
    })
    assert.equal((await state()).result.stats.damage, 6200)
    assert.match(await p.textContent('.linkLine'), /引爆/)
    await p.evaluate(() => {
      continueFight(false)
      panel(3)
    })
    await tap('#buildButton')
    await tap('.kitTabs [data-mode="2"]')
    await tap('[data-apply="2"]')
    assert.equal((await state()).synergy.name, '格挡反击')
    await p.evaluate(() => {
      s.auto = false
      panel(2)
      s.count = 5
      challenge()
      advanceTime(400)
      cast(0)
      advanceTime(1650)
    })
    const guard = await state()
    assert.equal(guard.synergy.resolve, 1)
    assert.equal(guard.combat.sources['反击'], 368)
    assert.equal(guard.combat.sources['反伤'], 150)
    await p.evaluate(() => {
      challenge()
      panel(3)
      openType(1)
      selectSpell(12)
      fitSpell(0)
    })
    assert.equal((await state()).synergy.name, null)
    assert.equal((await state()).synergy.resolve, 0)
    await tap('#plans button:first-child')
    const restored = await state()
    assert.deepEqual(restored.book.pages, original)
    assert.equal(restored.mode, 0)
    await p.evaluate(() => equip(-1, 1))
    assert.equal((await state()).synergy.name, '灼烧引爆')
    await tap('#plans button:nth-child(2)')
    assert.equal((await state()).synergy.name, null)
    await p.reload({ timeout: 90000 })
    assert.deepEqual((await state()).book.pages, original)
    assert.deepEqual(errors, [])
    console.log('通过 · 流派试用 / 灼烧引爆与格挡反击 / 核心技能移除 / 原方案恢复与读档')
  } finally {
    await p.context().close()
  }
}
