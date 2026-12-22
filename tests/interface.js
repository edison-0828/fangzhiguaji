import assert from 'node:assert/strict'

export async function checkInterface(browser, start) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(6000)
  const tap = (q) => p.tap(q)
  const tab = (i) => tap('footer button:nth-child(' + i + ')')
  const state = () => p.evaluate(() => JSON.parse(render_game_to_text()))
  await p.addInitScript(() => {
    if (!localStorage.forestV1)
      localStorage.forestV1 = JSON.stringify({
        lv: 30,
        gold: 4200,
        stage: 2,
        gear: [0, 1, 3],
        bag: [0, 1, 3, 4],
        last: Date.now() - 121000,
      })
  })
  await p.goto(start, { timeout: 90000 })
  assert.equal((await state()).page, '离线收获')
  assert.equal((await state()).lv, 30)
  assert.equal((await state()).gear.length, 8)
  assert.ok((await state()).bank > 0)
  await tap('.dismiss')
  await tap('#settings')
  await tap('[data-option="lowFX"]')
  const lowFX = (await state()).lowFX
  assert.equal(typeof lowFX, 'boolean')
  await p.keyboard.press('Escape')
  assert.ok(!(await p.isVisible('dialog')))
  await p.reload({ timeout: 90000 })
  assert.equal((await state()).lowFX, lowFX)
  await tab(5)
  await tap('#place0')
  await tap('dialog [onclick="panel(3)"]')
  await tap('#sHead .backLink')
  assert.equal((await state()).page, '营地')
  await tap('#place3')
  await tap('.trow button')
  await tap('.dismiss')
  assert.equal(await p.getAttribute('dialog', 'aria-label'), '商店')
  await p.tap('#shade', { position: { x: 10, y: 12 } })
  assert.ok(!(await p.isVisible('dialog')))
  await p.keyboard.press('Escape')
  assert.equal((await state()).page, '冒险')
  await tab(1)
  await tap('#upgradeHint')
  await tap('#pack .backLink')
  assert.equal((await state()).page, '角色')
  await p.evaluate(() => {
    document.documentElement.style.setProperty('--safe-top', '34px')
    document.documentElement.style.setProperty('--safe-bottom', '26px')
  })
  for (const [width, height] of [
    [390, 844],
    [320, 568],
  ]) {
    await p.setViewportSize({ width, height })
    const flags = await p.evaluate(() => {
      const flags = []
      for (let cycle = 0; cycle < 5; cycle++) {
        for (const [i, id] of ['#role', '#pack', '#scene', '#school', '#town'].entries()) {
          document.querySelectorAll('footer button')[i].click()
          const el = document.querySelector(id)
          const bar = document.querySelector('footer').getBoundingClientRect()
          const top = document.querySelector('main').getBoundingClientRect().top
          if (
            el.hidden ||
            document.querySelectorAll('footer [aria-current=page]').length !== 1 ||
            bar.bottom > innerHeight - 25 ||
            top < 33 ||
            el.scrollWidth > el.clientWidth + 1
          )
            flags.push(id)
        }
      }
      return flags
    })
    assert.deepEqual(flags, [])
    await tab(2)
    await tap('#tools button:last-child')
    await p.locator('#gearFilter .gold').scrollIntoViewIfNeeded()
    assert.ok(
      await p.evaluate(() => {
        const d = document.querySelector('dialog')
        const b = d.getBoundingClientRect(),
          close = d.querySelector('.dismiss').getBoundingClientRect()
        return b.top >= 33 && close.top >= b.top && d.scrollWidth <= d.clientWidth + 1
      }),
    )
    await tap('.dismiss')
    await tab(3)
    await tap('#settings')
    await p.evaluate(() => {
      document.querySelector('.settingHelp p').textContent = '界面测试LongText'.repeat(80)
    })
    assert.ok(
      await p.evaluate(() => {
        const d = document.querySelector('dialog')
        return d.scrollHeight > d.clientHeight && d.scrollWidth <= d.clientWidth + 1
      }),
    )
    await tap('.dismiss')
  }
  const recovery = await p.evaluate(() => {
    Object.defineProperty(document, 'hidden', { configurable: true, value: true })
    document.dispatchEvent(new Event('visibilitychange'))
    const before = s.bank
    s.last -= 120000
    delete document.hidden
    document.dispatchEvent(new Event('visibilitychange'))
    const credited = s.bank
    window.dispatchEvent(new PageTransitionEvent('pageshow', { persisted: true }))
    return [before, credited, s.bank]
  })
  assert.ok(recovery[1] > recovery[0])
  assert.equal(recovery[2], recovery[1])
  assert.deepEqual(errors, [])
  await p.context().close()
  console.log(
    '通过 · 旧档迁移 / 离线与后台恢复 / 特效偏好 / 返回与遮罩 / 安全区、长文案、50 次切页',
  )
}
