import assert from 'node:assert/strict'
export async function checkArt(browser, start) {
  const p = await browser.newPage({
    viewport: { width: 320, height: 568 },
    isMobile: true,
    hasTouch: true,
    reducedMotion: 'no-preference',
  })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  try {
    await p.addInitScript(() => {
      window.requestAnimationFrame = () => 0
      Math.random = () => 0.1
    })
    await p.goto(start, { timeout: 90000 })
    const art = await p.evaluate(async () => {
      panel(9)
      showDrops()
      const images = [...document.querySelectorAll('.relicRow img.weaponArt')]
      await Promise.all(images.map((im) => im.decode()))
      document.querySelector('.focusLink').click()
      const paths = [...document.querySelectorAll('#tracker .setGrid .sigil path')]
      return [
        new Set(images.map((im) => im.src)).size,
        new Set(paths.map((el) => el.getAttribute('d'))).size,
      ]
    })
    assert.deepEqual(art, [5, 6])
    const modes = []
    for (const low of [false, true]) {
      await p.evaluate(() => localStorage.clear())
      await p.reload({ timeout: 90000 })
      const snapshot = await p.evaluate((low) => {
        s.lowFX = low
        const rows = []
        for (const id of [1, 2, 3, 4, 5, 6]) {
          if (JSON.parse(render_game_to_text()).enemy.b) challenge()
          panel(3)
          buildGuide(id)
          tryBuild(id)
          const label = document.querySelector('#sLabel strong')
          if (!label.querySelector('.sigil') || label.scrollWidth > label.clientWidth + 1)
            throw Error('Skill heading ' + id)
          panel(2)
          s.count = 5
          s.auto = false
          challenge()
          advanceTime(400)
          cast(0)
          if (id === 1) {
            advanceTime(380)
            cast(1)
            advanceTime(140)
          } else advanceTime(id === 2 ? 1540 : id === 5 ? 160 : 395)
          rows.push(JSON.parse(render_game_to_text()).combat.sources)
        }
        challenge()
        s.count = 5
        challenge()
        advanceTime(3700)
        return {
          rows,
          width: document.querySelector('#scene canvas').width,
          warning: document.querySelector('#alert').classList.contains('danger'),
        }
      }, low)
      assert.equal(snapshot.width, low ? 400 : 800)
      assert.ok(snapshot.warning)
      ;['引爆', '反击', '连斩', '落雷', '狂袭', '碎裂'].forEach((name, i) =>
        assert.ok(JSON.stringify(snapshot.rows[i]).includes(name), name),
      )
      modes.push(snapshot.rows)
    }
    assert.deepEqual(...modes)
    assert.deepEqual(errors, [])
  } finally {
    await p.close()
  }
}
