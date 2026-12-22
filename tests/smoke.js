import { checkArt } from './art.js'
import { checkSets } from './sets.js'
import { checkBuilds } from './builds.js'
import { checkBoss } from './boss.js'
import { checkInterface } from './interface.js'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: process.env.PLAYWRIGHT_CHANNEL || undefined })
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  let errors = []
  page.on('pageerror', (err) => {
    errors.push(err)
    console.error(err.stack)
  })
  page.setDefaultTimeout(6000)
  const start = new URL('../dist/index.html', import.meta.url).href
  const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()))
  const tap = (selector) => page.tap(selector)
  const tab = (n) => tap('footer button:nth-child(' + n + ')')
  const advance = (ms) => page.evaluate((ms) => window.advanceTime(ms), ms)
  await page.goto(start, { timeout: 90000 })
  await page.waitForTimeout(800)
  assert.equal(errors.length, 0)
  assert.equal((await state()).page, '冒险')
  await advance(5000)
  assert.ok((await state()).total > 0)
  await tap('#settings')
  await tap('dialog .row button')
  assert.equal((await state()).sound, false)
  await tap('.dismiss')
  await tap('#portrait')
  await tap('#equippedName')
  await tap('.looks:nth-child(4) button:last-child')
  await tap('.looks:nth-child(5) button:last-child')
  assert.equal((await state()).forge, 0)
  await tap('.dismiss')
  await tap('[aria-label=武器]')

  await tap('.gearList .seeDiff')
  const preview = Number(await page.locator('.deltas div:first-child b:last-of-type').textContent())
  assert.equal((await state()).gear[0], 0)
  await tap('.gearActions .frame')
  await tap('.dismiss')
  await tap('#upgradeHint')
  assert.equal((await state()).inventory.upgrades, true)
  await tap('#tools button:last-child')
  await tap('label:has(input[name=quality][value="1"])')
  await tap('label:has(input[name=slot][value="0"])')
  await tap('#gearFilter .gold')
  assert.deepEqual(
    await page.locator('#cells [data-j]').evaluateAll((nodes) => nodes.map((n) => n.dataset.j)),
    ['4'],
  )
  await tap('#inspect button')
  await tap('.gearActions .gold')
  assert.equal((await state()).power, preview)
  assert.match(await page.innerText('#toast'), /穿戴成功.*↑ 战力/)
  assert.equal(await page.getAttribute('#toast', 'data-kind'), 'gain')
  await tap('.emptymsg button')
  await tap('#tools button:first-of-type')
  await tap('.orderOptions button:nth-child(2)')
  assert.equal((await state()).inventory.order, 1)
  await tap('[data-j="0"]')
  assert.ok(
    await page
      .locator('#cells .selected')
      .evaluate((el) => getComputedStyle(el, '::before').content !== 'none'),
  )
  await tap('.lockToggle')
  assert.equal(await page.getAttribute('.lockToggle', 'aria-pressed'), 'true')
  assert.equal(await page.locator('.selected .lock').count(), 1)
  assert.match(await page.innerText('#toast'), /已锁定/)
  assert.ok(
    await page.evaluate(
      () =>
        document.querySelector('#toast').getBoundingClientRect().bottom <=
        document.querySelector('#inspect').getBoundingClientRect().top,
    ),
  )
  await tap('#commands .danger')
  assert.equal(await page.textContent('#toast'), '')
  assert.ok(await page.isDisabled('#commands .danger'))
  await tap('[data-j="0"]')
  assert.equal(await page.getAttribute('#toast', 'data-kind'), 'error')
  await tap('#commands button:nth-child(2)')
  assert.deepEqual((await state()).inventory.marked, [])
  await tap('#commands button:first-child')
  await tap('[data-j="0"]')
  await tap('#inspect button:nth-child(2)')
  await tap('#commands .danger')
  await tap('#commands button:nth-child(2)')
  assert.deepEqual((await state()).inventory.marked, [0])
  await tap('#commands .danger')
  await tap('dialog .pflex .danger')
  assert.match(await page.innerText('#toast'), /分解完成/)
  assert.equal(await page.locator('[data-j="0"]').count(), 0)
  await tab(1)
  assert.equal((await state()).gear[0], 4)
  await tap('#actions button')
  assert.equal(await page.locator('.job button[data-active=true]:disabled').count(), 1)
  await tap('dialog .job:nth-child(4) button')
  assert.match(await page.innerText('#toast'), /已切换至.*战力/)
  await tap('#points')
  await tap('button.addPoint')
  assert.match(await page.innerText('#toast'), /力量 \+1.*战力/)
  await tap('button[onclick="point(0,-1)"]')
  await tap('.dismiss')
  await tab(2)
  assert.equal((await state()).page, '背包')
  await page.evaluate(() => pickupPanel())
  await tap('dialog .frame')
  assert.equal((await state()).pickup, -1)
  await tab(4)
  assert.equal((await state()).page, '技能')
  await tab(5)
  assert.equal((await state()).page, '营地')
  await page.evaluate(() => visit(2))
  await page.locator('dialog .trow button').first().tap()
  assert.equal((await state()).forge, 1)
  await tap('.dismiss')
  await tab(3)
  await page.evaluate(() => mapOpen())
  assert.equal((await state()).page, '世界地图')
  await page.evaluate(() => {
    panel(2)
    save()
  })
  await page.reload({ timeout: 90000 })
  const saved = await state()
  assert.deepEqual([saved.gear[0], saved.mode, saved.forge], [4, 1, 1])
  await page.setViewportSize({ width: 320, height: 568 })
  await advance(25000)
  await tap('#boss')
  await advance(10000)
  assert.equal(errors.length, 0)
  console.log('通过 · 战斗 / 试穿 / 换装 / 职业 / 背包 / 技能 / 营地强化 / 地图 / 读档 / 小屏首领')
  await page.context().close()
  await checkSkills(browser, start)
  await checkCamp(browser, start)
  await checkWorld(browser, start)
  await checkBoss(browser, start)
  await checkBuilds(browser, start)
  await checkSets(browser, start)
  await checkArt(browser, start)
  await checkInterface(browser, start)
} finally {
  await browser.close()
}

async function checkSkills(browser, start) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  })
  let errors = []
  page.on('pageerror', (err) => {
    errors.push(err)
    console.error(err.stack)
  })
  page.setDefaultTimeout(6000)
  const state = () => page.evaluate(() => JSON.parse(window.render_game_to_text()))
  const tap = (selector) => page.tap(selector)
  const tab = (n) => tap('footer button:nth-child(' + n + ')')
  const advance = (ms) => page.evaluate((ms) => window.advanceTime(ms), ms)
  await page.goto(start, { timeout: 90000 })
  await page.evaluate(() => {
    s.auto = false
    s.village.tower = 2
    s.gold = 2550
    save()
  })
  await tab(4)
  const upgrade = '#sDetail button.gold'
  const current = '#sDetail .effects > :first-child .spellText'
  const next = '#sDetail .effects > :nth-child(2) .spellText'
  const detail = () => page.textContent('#sDetail')
  const base = await state()
  assert.match(await detail(), /225 金币/)
  assert.match(await detail(), /总冷却 2.9 秒/)
  for (const cost of [225, 450]) {
    const preview = await page.textContent(next)
    const gold = (await state()).gold
    await tap(upgrade)
    assert.equal(await page.getAttribute('#toast', 'data-kind'), 'gain')
    assert.ok(
      await page.evaluate(
        () =>
          document.querySelector('#toast').getBoundingClientRect().right <
          document.querySelector('#sLabel button').getBoundingClientRect().left,
      ),
    )
    assert.equal((await state()).gold, gold - cost)
    assert.equal(await page.textContent(current), preview)
  }
  assert.equal(await page.locator('[data-skill="0"] .evolve').count(), 1)
  await tap('#sTabs button:last-child')
  await tap('.paths button:last-child')
  assert.match(await detail(), /总冷却 2 秒/)
  await tap('#sTabs button:first-child')
  await tap('[data-skill="4"]')
  await tap('#sDetail .frame')
  assert.match(await page.textContent('dialog'), /槽位 2 · 烈焰旋涡→ 雷霆链击/)
  await tap('dialog [onclick="fitSpell(1)"]')
  await tap('#sLabel button')
  await tap('#autoRule')
  assert.equal(await page.getAttribute('#autoRule', 'aria-pressed'), 'true')
  assert.match(await page.innerText('#toast'), /已开启/)
  await tap('#autoRule')
  assert.equal(await page.getAttribute('#sLabel button', 'data-active'), 'false')
  await tap('dialog [onclick="cycleRule(4)"]')
  await tap('dialog [onclick="raiseRule(1)"]')
  await tap('.dismiss')
  const custom = (await state()).book.pages[0]
  assert.deepEqual(custom.a, [0, 4, 2, 3])
  assert.deepEqual(custom.order, [1, 2, 3, 0])
  assert.equal(custom.rules[4], 1)
  assert.equal(custom.paths[0], 2)
  await tap('#plans button:nth-child(2)')
  assert.deepEqual((await state()).book.pages[1], base.book.pages[1])
  await tap('[data-skill="0"]')
  assert.equal((await state()).book.lv[0], 3)
  assert.match(await detail(), /总冷却 2.9 秒/)
  await tap('#plans button:first-child')
  assert.deepEqual((await state()).book.pages[0], custom)
  await tap('#sTabs button:nth-child(2)')
  await tap('[data-skill="11"]')
  await tap(upgrade)
  await tap('#sTabs button:first-child')
  assert.match(await detail(), /总冷却 2 秒/)
  await tap('#sTabs button:last-child')
  await tap('.paths button:first-child')
  assert.match(await detail(), /总冷却 2.8 秒/)
  await tap('.paths button:last-child')
  await tap('#sTabs button:first-child')
  await tap(upgrade)
  await tap(upgrade)
  assert.equal((await state()).book.lv[0], 5)
  assert.ok(await page.isDisabled(upgrade))
  assert.equal(await page.locator(next).count(), 0)
  await tap('[data-skill="1"]')
  assert.match(await detail(), /缺 150 金币/)
  assert.ok(await page.isDisabled(upgrade))
  const stored = await state()
  await page.reload({ timeout: 90000 })
  assert.deepEqual((await state()).book, stored.book)
  assert.equal((await state()).gold, stored.gold)
  await tab(4)
  await page.setViewportSize({ width: 320, height: 568 })
  await tap('[data-skill="6"]')
  assert.ok(
    await page.evaluate(() => {
      const elements = document.querySelectorAll('#sDetail,#loadout button,#library button')
      return [...elements].every(
        (el) => el.scrollHeight <= el.clientHeight + 1 && el.scrollWidth <= el.clientWidth + 1,
      )
    }),
  )
  await tap('#sDetail button.frame')
  await tap('.dismiss')
  await tap('#sLabel button')
  await page.locator('#autoRule').scrollIntoViewIfNeeded()
  await tap('.dismiss')
  await tab(3)
  const castState = await page.evaluate(() => {
    for (let k = 0; k < 120; k++) {
      advanceTime(100)
      const snap = JSON.parse(render_game_to_text())
      if (!snap.cool[0] && !snap.wait && snap.enemy.age >= 0.35) {
        document.querySelector('section button').click()
        if (JSON.parse(render_game_to_text()).cool[0]) break
      }
    }
    return JSON.parse(render_game_to_text())
  })
  assert.equal(castState.cool[0], 2)
  assert.ok(castState.motion.spells.some((f) => f.name === '疾风斩' && f.path === 2))
  await advance(200)
  assert.match(await page.getAttribute('section button', 'aria-label'), /剩余/)
  console.log(
    '通过 · 折扣升级 / 进化 / 替换 / 顺序与条件 / 方案隔离 / 被动冷却 / 满级与缺金币 / 读档与实战',
  )
  assert.equal(errors.length, 0)
}

async function checkCamp(browser, start) {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  page.setDefaultTimeout(6000)
  const tap = (selector) => page.tap(selector)
  const state = () => page.evaluate(() => JSON.parse(render_game_to_text()))
  const text = () => page.innerText('dialog')
  const camp = () => tap('footer button:nth-child(5)')
  const visitSite = (j) => tap('#place' + j)
  const close = () => tap('.dismiss')
  await page.clock.install({ time: new Date(2026, 0, 10, 12) })
  await page.goto(start, { timeout: 90000 })
  await page.evaluate(() => {
    s.gold = 10000
    s.village.ore = 2.5
  })
  await camp()
  await visitSite(0)
  assert.match(await text(), /238 金币/)
  await tap('[onclick="townAct(0)"]')
  assert.equal((await state()).gold, 9200)
  await tap('dialog [onclick="panel(3)"]')
  assert.match(await page.innerText('#sDetail'), /238 金币/)
  await camp()
  await visitSite(1)
  assert.match(await text(), /满仓还需/)
  const ore = (await state()).stock[0]
  assert.equal(await page.locator('.trow .gold').count(), 1)
  assert.equal(await page.getAttribute('#takeOre', 'class'), 'gold')
  await tap('#takeOre')
  assert.equal(await page.getAttribute('[onclick="townAct(1)"]', 'class'), 'gold')
  assert.match(await page.innerText('#toast'), /铁矿石 \+2/)
  assert.equal((await state()).stock[0], ore + 2)
  assert.ok((await state()).village.ore >= 0.5 && (await page.isDisabled('#takeOre')))
  await tap('[onclick="townAct(1)"]')
  assert.equal((await state()).townView.capacity, 108)
  assert.equal((await state()).townView.rate, 9)
  await close()
  await visitSite(2)
  await tap('[onclick="townAct(3)"]')
  assert.equal((await state()).forge, 1)
  assert.equal((await state()).stock[0], ore - 6)
  await close()
  await visitSite(3)
  const before = await state()
  const offer = '[onclick="reviewPurchase(2)"]'
  await tap(offer)
  await tap('#cancelBuy')
  assert.equal((await state()).gold, before.gold)
  for (let i = 0; i < 3; i++) {
    await tap(offer)
    await tap('#confirmBuy')
    await page.evaluate(() => buyTown(2))
  }
  assert.ok(await page.isDisabled(offer))
  assert.equal((await state()).gold, before.gold - 900)
  assert.equal((await state()).stock[0], before.stock[0] + 12)
  await page.reload({ timeout: 90000 })
  await page.setViewportSize({ width: 320, height: 568 })
  await camp()
  await visitSite(3)
  assert.ok(await page.isDisabled(offer))
  await page.clock.fastForward('13:00:00')
  await page.waitForFunction(
    () => !document.querySelector('[onclick="reviewPurchase(2)"]').disabled,
  )
  assert.equal((await state()).village.sales[2], 0)
  await close()
  await visitSite(4)
  const fire = await state()
  await tap('[onclick="reviewFire()"]')
  await close()
  assert.equal((await state()).gems, fire.gems)
  await tap('[onclick="reviewFire()"]')
  await tap('#confirmFire')
  await page.evaluate(() => townAct(4))
  assert.equal((await state()).gems, fire.gems - 10)
  assert.equal((await state()).camp, fire.camp + 1)
  const bank = await page.evaluate(() => {
    const before = s.bank
    document.querySelector('dialog [onclick="quick()"]').click()
    return s.bank - before
  })
  assert.equal(bank, 48146)
  assert.equal((await state()).fast, 1)
  await tap('#campClaim')
  assert.equal((await state()).page, '冒险')
  await camp()
  await visitSite(5)
  const gold = (await state()).gold
  for (const k of [0, 1, 0]) await tap('[onclick="hire(' + k + ')"]')
  assert.equal((await state()).gold, gold - 1300)
  assert.equal((await state()).village.buddy, 0)
  await close()
  await page.evaluate(() => {
    s.village.jobs[0] = 10
  })
  await visitSite(6)
  await tap('#claim0')
  await page.evaluate(() => guildClaim(0))
  assert.equal((await state()).gold, gold - 1300 + 350)
  assert.ok(await page.isDisabled('#claim0'))
  await close()
  await page.evaluate(() => {
    s.gold = s.gems = s.stock[0] = 0
    s.capacity = 0
    s.village.stamp = Date.now() - 13 * 3600 * 1000
  })
  await visitSite(1)
  assert.ok(await page.isDisabled('#takeOre'))
  await page.evaluate(() => collectMine())
  assert.equal((await state()).village.ore, 108)
  await close()
  await visitSite(2)
  assert.match(await text(), /缺 780 金币/)
  assert.match(await text(), /缺 8 铁矿石/)
  await close()
  await visitSite(4)
  assert.match(await text(), /缺 10 晶石/)
  await close()
  await page.evaluate(() => {
    s.village.tower = 5
    s.village.mine = 6
  })
  for (const j of [0, 1]) {
    await visitSite(j)
    assert.match(await text(), /已满级/)
    await close()
  }
  assert.deepEqual(errors, [])
  await page.context().close()
  console.log('通过 · 营地七座建筑 / 商店确认、限购、读档和跨日 / 满仓保护 / 资源缺口 / 委托防重复')
}

async function checkWorld(browser, start) {
  const p = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
    reducedMotion: 'reduce',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  p.setDefaultTimeout(6000)
  const map = () => p.tap('#atlasButton')
  const tap = (sel) => p.tap(sel)
  const state = () => p.evaluate(() => JSON.parse(render_game_to_text()))
  const win = async () => {
    await p.evaluate(() => {
      const old = s.forge
      s.forge = 5000
      advanceTime(1500)
      s.forge = old
      save()
    })
    const r = (await state()).result
    assert.equal(r?.win, true)
    return r
  }
  const leave = () => tap('dialog [onclick="continueFight(false)"]')
  const retry = () => tap('dialog [onclick="continueFight(true)"]')
  await p.goto(start, { timeout: 90000 })
  await map()
  assert.ok(await p.isDisabled('#mapChallenge'))
  await tap('#zone3')
  assert.match(await p.innerText('#toast'), /未解锁/)
  assert.equal(await p.locator('#roads .blocked[aria-pressed=true]').count(), 1)
  assert.match(await p.innerText('#departRow'), /通关 3-3/)
  await p.evaluate(() => travel(true))
  assert.equal((await state()).stage, 1)
  await tap('#frontier')
  await p.evaluate(() => {
    s.count = 5
    advanceTime(20)
  })
  await tap('#charted button')
  await tap('.focusLink')
  await tap('[data-set="3"]')
  await tap('#trackSet')
  const before = await state()
  assert.equal(await p.getAttribute('#mapChallenge', 'class'), 'gold')
  assert.equal(await p.getAttribute('#mapTravel', 'class'), 'frame')
  assert.equal(await p.locator('#roads [aria-current=step]').count(), 1)
  await tap('#mapChallenge')
  assert.match(await p.innerText('#toast'), /已开战/)
  const first = await win()
  assert.equal(first.first, true)
  assert.match(first.loot, /森王之戒/)
  const cleared = await state()
  const ring = cleared.copies[cleared.bag.at(-1)]
  assert.equal(ring.set, 3)
  assert.equal(ring.base, 'zone0')
  assert.equal(ring.traits.length, 4)
  assert.equal(cleared.stage, 2)
  assert.equal(cleared.gems, before.gems + 5)
  assert.equal(cleared.explore.furthest, 2)
  await retry()
  assert.equal((await state()).stage, 1)
  const repeated = await win()
  assert.equal(repeated.first, false)
  const after = await state()
  assert.equal(after.gems, cleared.gems)
  assert.equal(after.explore.furthest, 2)
  assert.equal(after.stage, 1)
  assert.ok(after.bank >= cleared.bank + 600 && after.ex >= cleared.ex + 600)
  assert.equal(after.bag.length, cleared.bag.length + 1)
  await leave()
  await map()
  await tap('#frontier')
  await tap('#mapTravel')
  assert.equal((await state()).stage, 2)
  await p.setViewportSize({ width: 320, height: 568 })
  await p.evaluate(() => {
    s.explore.furthest = 15
    s.explore.marks[15] = 4
    s.capacity = s.bag.length + s.stock.filter((n, i) => n || s.socket === i).length
    save()
  })
  await map()
  await tap('#frontier')
  assert.match(await p.innerText('#mapCount'), /4\/5/)
  assert.ok(await p.isDisabled('#mapChallenge'))
  await tap('#charted button')
  assert.equal(await p.locator('[data-relic]').count(), 5)
  await tap('[data-relic="3"]')
  assert.equal((await state()).destination, 12)
  assert.match(await p.innerText('#zoneLoot'), /焚城之刃/)
  await tap('#mapChallenge')
  assert.match((await win()).loot, /背包已满/)
  await retry()
  await win()
  await leave()
  assert.deepEqual((await state()).explore.vault, [3, 3])
  await p.reload({ timeout: 90000 })
  await map()
  await tap('#charted button')
  assert.ok(await p.isDisabled('#claimRelics'))
  await tap('.dismiss')
  await p.evaluate(() => {
    s.capacity++
  })
  await tap('#charted button')
  await tap('.focusLink')
  await tap('[data-set="5"]')
  await tap('#trackSet')
  await tap('#charted button')
  await tap('#claimRelics')
  const partial = await state()
  assert.equal(partial.focusSet, 5)
  assert.equal(partial.copies[partial.bag.at(-1)].set, 3)
  assert.deepEqual(partial.explore.vault, [3])
  assert.equal(partial.copies[partial.bag.at(-1)].base, 'zone3')
  await tap('.dismiss')
  await p.evaluate(() => {
    s.capacity += 10
  })
  await tap('#charted button')
  await tap('#claimRelics')
  await p.evaluate(() => collectRelics())
  const final = await state()
  assert.deepEqual(final.explore.vault, [])
  assert.equal(final.bag.length, partial.bag.length + 1)
  assert.equal(final.copies[final.bag.at(-1)].base, 'zone3')
  await p.reload({ timeout: 90000 })
  assert.deepEqual((await state()).explore.vault, [])
  await map()
  await tap('#frontier')
  await tap('#mapTravel')
  assert.equal((await state()).stage, 15)
  assert.ok((await state()).count >= 4)
  await p.evaluate(() => {
    s.count = 5
  })
  await tap('#boss')
  assert.match((await win()).notice, /无尽雪境/)
  await leave()
  await map()
  assert.equal((await state()).explore.furthest, 16)
  assert.ok(await p.locator('[data-stage="16"]').isVisible())
  assert.deepEqual(errors, [])
  await p.context().close()
  console.log('通过 · 地图解锁 / 首通与再战 / 主线进度 / 定向掉落 / 满包暂存与分批补领 / 无尽雪境')
}
