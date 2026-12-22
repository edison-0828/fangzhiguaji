import assert from 'node:assert/strict'
export async function checkBoss(browser, start, shot = async () => {}) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  try {
    // Drive combat with the game's clock, independent of machine frame rate.
    await page.addInitScript(() => {
      window.requestAnimationFrame = () => 0
      Math.random = () => 0.1
    })
    await page.goto(start, { timeout: 90000 })
    const snapshot = () => page.evaluate(() => JSON.parse(render_game_to_text()))
    const advance = (ms) => page.evaluate((ms) => advanceTime(ms), ms)
    await page.evaluate(() => {
      s.auto = false
      s.count = 5
      s.book.pages[0].a = [1, 4, 5, 2]
      panel(3)
      panel(2)
      challenge()
      advanceTime(400)
      for (let i = 0; i < 4; i++) cast(i)
      advanceTime(20)
    })
    const initial = await snapshot()
    assert.equal(initial.enemy.shock, 1)
    assert.equal(initial.enemy.burn, 5)
    assert.ok(initial.enemy.frozen > 0 && initial.enemy.a > 2 && initial.shield > 0)
    assert.equal(initial.combat.healing, 0)
    assert.equal(await page.locator('#conditions span').count(), 4)
    await shot(page, 'status')
    await advance(2600)
    const hit = await snapshot()
    assert.equal(hit.combat.events.block, 1)
    assert.equal(hit.combat.events.full, 1)
    assert.equal(hit.enemy.shock, 0)
    assert.ok(hit.combat.sources['灼烧'] > 0 && hit.combat.sources['感电'] > 0)
    assert.equal(hit.combat.taken, 0)
    assert.ok(hit.combat.blocked > 0)
    await page.evaluate(() => {
      s.auto = true
      advanceTime(60000)
    })
    const victory = await snapshot(),
      r = victory.result
    assert.ok(r.win)
    assert.equal(r.stats.damage, initial.enemy.m)
    assert.equal(r.stats.events.kill, 1)
    assert.equal(
      r.stats.breakdown.reduce((n, row) => n + row.value, 0),
      r.stats.damage,
    )
    assert.equal(r.stats.critRate, 100)
    await shot(page, 'win')
    await page.setViewportSize({ width: 320, height: 568 })
    await page.evaluate(() => document.querySelector('.combatMore summary').click())
    await page.evaluate(() => (document.querySelector('.reportBody').scrollTop = 999))
    await shot(page, 'detail')
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector('.reportButtons').getBoundingClientRect().bottom <
          document.querySelector('dialog').getBoundingClientRect().bottom,
      ),
    )
    await page.evaluate(() => {
      s.auto = false
      continueFight(true)
      advanceTime(1)
    })
    assert.equal((await snapshot()).combat.damage, 0)
    await page.evaluate(() => {
      Math.random = () => 0.98
      advanceTime(22000)
    })
    const loss = (await snapshot()).result
    assert.equal(loss.reason, '首领重击致命')
    assert.equal(loss.stats.taken, initial.hp + loss.stats.healing)
    assert.ok(loss.stats.events.low > 0)
    assert.equal(loss.stats.heavy, 2)
    assert.equal(loss.stats.heavyBlocked, 0)
    assert.ok(loss.stats.heavyTaken > 0 && loss.stats.heavyTaken <= loss.stats.taken)
    assert.match(await page.innerText('.reportAdvice'), /漏挡 2 次重击/)
    await shot(page, 'loss')
    await page.evaluate(() => document.querySelector('.reportButtons .gold').click())
    assert.equal((await snapshot()).page, '技能')
    assert.equal((await snapshot()).stage, loss.stage)
    await page.evaluate(() => {
      panel(2)
      challenge()
    })
    assert.ok((await snapshot()).enemy.b)
    await page.evaluate(() => challenge())
    // Keep player alive against a high-HP boss to isolate the timeout path.
    await page.evaluate(() => {
      panel(2)
      s.stage = s.explore.furthest = 15
      s.count = 5
      challenge()
      for (let i = 0; i < 61; i++) {
        s.hp = 2100
        advanceTime(1000)
      }
    })
    const timeout = (await snapshot()).result
    assert.equal(timeout.reason, '时间耗尽')
    assert.equal(timeout.elapsed, '60.0')
    assert.equal(timeout.stats.dps, Math.round(timeout.stats.damage / 60))
    assert.match(await page.innerText('.reportAdvice'), /每秒约差/)
    await shot(page, 'timeout')
    await page.evaluate(() => {
      continueFight(false)
      s.stage = 1
      s.count = 5
      s.mode = 2
      challenge()
      advanceTime(400)
      cast(3)
      advanceTime(4600)
    })
    const tank = await snapshot()
    assert.equal(tank.combat.events.block, 1)
    assert.equal(tank.combat.events.hurt, 1)
    assert.equal(tank.combat.sources['反伤'], 300)
    // The second hit is heavy. Smart guard waits for the last window and manual-only never fires.
    await page.evaluate(() => {
      challenge()
      s.auto = true
      s.book.pages[0].rules = [4, 4, 5, 4, 4, 4, 4, 4]
      challenge()
      advanceTime(3600)
    })
    assert.match(await page.innerText('#alert'), /可用守护/)
    assert.equal((await snapshot()).shield, 0)
    await advance(700)
    assert.match(await page.innerText('#alert'), /护盾生效/)
    await advance(700)
    const protectedHit = await snapshot()
    assert.equal(protectedHit.combat.heavyBlocked, 1)
    assert.equal(protectedHit.combat.heavyTaken, 0)
    assert.equal(protectedHit.combat.events.cast, 1)
    await advance(2100)
    assert.doesNotMatch(await page.innerText('#alert'), /重击/)
    await page.evaluate(() => {
      challenge()
      s.book.pages[0].a = [5, 0, 4, 3]
      s.book.pages[0].p = [11, 8, 10]
      s.auto = false
      challenge()
      advanceTime(400)
      cast(0)
      cast(1)
    })
    const ice = await snapshot()
    assert.ok(ice.combat.sources['碎裂'] > 0)
    assert.equal(ice.enemy.frozen, 0)
    assert.ok(ice.enemy.a > 2)
    await advance(300)
    assert.equal((await snapshot()).combat.events.link, 1)
    await page.evaluate(() => {
      challenge()
      panel(3)
      selectSpell(4)
    })
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector('#sDetail button.gold').getBoundingClientRect().bottom <=
          document.querySelector('#sDetail').getBoundingClientRect().bottom,
      ),
    )
    assert.deepEqual(errors, [])
    console.log('通过 · 四种战斗状态 / 伤害守恒 / 胜负与再战 / 超时 / 小屏战报')
  } finally {
    await page.context().close()
  }
}
