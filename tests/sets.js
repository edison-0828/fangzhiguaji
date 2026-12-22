import assert from 'node:assert/strict'
export async function checkSets(browser, start) {
  const p = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
  })
  try {
    await p.addInitScript(() => {
      window.requestAnimationFrame = () => 0
      Math.random = () => 0.2
    })
    await p.goto(start, { timeout: 90000 })
    const data = await p.evaluate(() => {
      s.forge = 500
      s.focusSet = 3
      s.book.pages[0].a = [0, 7, 2, 3]
      advanceTime(180000)
      const ids = s.bag.filter((i) => i >= 19).slice(0, 8)
      const slots = [1, 2, 0, 3, 7, 4, 5, 6]
      panel(1)
      for (let i = 0; i < 5; i++) equip(slots[i], ids[i])
      const before = s.gear.join()
      gearCompare(ids[5])
      const preview = document.querySelector('.setPreview').innerText
      const same = before === s.gear.join()
      const scroll = document.querySelector('.gearScroll')
      const fits =
        scroll.getBoundingClientRect().bottom <=
        document.querySelector('.gearActions').getBoundingClientRect().top + 1
      dismissSheet()
      equip(slots[5], ids[5])
      save()
      return { ids, preview, same, fits, gear: s.gear, copies: s.copies }
    })
    assert.equal(data.ids.length, 8)
    assert.ok(data.same && data.fits)
    assert.match(data.preview, /5 → 6/)
    assert.match(data.preview, /激活 6 件/)
    assert.ok(data.ids.every((i) => data.copies[i].set === 3))
    await p.reload({ timeout: 90000 })
    const saved = await p.evaluate(() => ({ gear: s.gear, copies: s.copies, old: s.mods[4] }))
    assert.deepEqual(saved.gear, data.gear)
    assert.deepEqual(saved.copies, data.copies)
    assert.deepEqual(saved.old, [0, 6])
    console.log('通过 · 普通怪八部位掉落 / 第六件试穿与穿戴 / 小屏操作区 / 新旧词条读档')
    await p.evaluate(() => {
      s.mode = 0
      s.book.id = 1
      s.forge = 6
      s.auto = false
      s.gear = [19, 20, 21, 22, 23, 24, 25, 26]
      s.bag = [...s.gear, 27, 28, 29, 30, 31, 32]
      s.copies = {}
      for (const [i, base] of [
        2,
        5,
        6,
        14,
        16,
        17,
        18,
        15,
        17,
        17,
        17,
        17,
        17,
        'zone3',
      ].entries()) {
        s.copies[19 + i] = {
          base,
          set: i < 6 || i >= 9 ? 4 : 5,
          traits: [
            [5, 1],
            [0, i === 8 ? 4 : 2],
            [1, 20],
            ...([2, 14, 'zone3'].includes(base) ? [[3, 1]] : []),
          ],
        }
      }
      s.copies[29].traits = [
        [5, 1],
        [0, 10],
        [1, 100],
      ]
      s.copies[31].traits = [
        [5, 1],
        [2, 1],
        [1, 20],
      ]
      s.copies[32].set = 1
      s.locks = [30]
      save()
    })
    await p.reload({ timeout: 90000 })
    const state = () => p.evaluate(() => JSON.parse(render_game_to_text()))
    const click = (sel) => p.locator(sel).evaluate((node) => node.click())
    await p.evaluate(() => panel(0))
    await click('#summary button')
    assert.match(await p.innerText('.powerPanel'), /雷鸣套 · 6 件/)
    await click('.dismiss')
    await click('#upgradeHint')
    assert.ok(!(await state()).inventory.ids.includes(27))
    assert.ok(!(await state()).inventory.ids.includes(32))
    await p.evaluate(() => filterSet(-1))
    await click('[data-j="32"]')
    assert.match(await p.innerText('#inspect'), /雷鸣套 6 件失效 · 战力 \+/)
    await click('#inspect .itemActions button:last-child')
    await click('.gearActions button:first-child')
    assert.equal((await state()).gear[0], 19)
    await click('[data-j="27"]')
    assert.equal(await p.locator('[data-j="27"] .risk').count(), 1)
    await click('#inspect .itemActions button:last-child')
    assert.match(await p.innerText('.ratingBox'), /雷鸣套 6 件失效/)
    assert.equal((await state()).gear[5], 24)
    const preview = Number(await p.locator('.deltas div:first-child b:last-of-type').textContent())
    assert.ok(preview < (await state()).power)
    await click('.gearActions .danger')
    assert.equal((await state()).power, preview)
    await click('[data-j="24"]')
    await click('#inspect .itemActions button:first-child')
    assert.match(await p.innerText('.ratingBox'), /雷鸣套 6 件激活/)
    await click('.gearActions .gold')
    await click('#commands .danger')
    await click('#inspect button:first-child')
    assert.deepEqual((await state()).inventory.marked, [28])
    await click('#commands .danger')
    await click('dialog .pflex .danger')
    const final = await state()
    assert.ok(!final.bag.includes(28) && [24, 27, 29, 30, 31].every((i) => final.bag.includes(i)))
    assert.deepEqual(final.locks, [30])
    console.log('通过 · 战力详情 / 拆套风险与恢复 / 推荐过滤 / 重复装分解保护')
  } finally {
    await p.close()
  }
}
