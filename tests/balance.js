// Paired combat runs, using the real clock and spell / damage engines.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
import { builds } from '../src/skills/builds.js'
const html = await readFile('src/page.html', 'utf8')
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
import './src/bootstrap.js'
export {step} from './src/combat/tick.js'
export {spawn,result} from './src/combat/encounter.js'
export {runtime} from './src/core/session.js'
export {max} from './src/character/stats.js'
export {builds,trialPage} from './src/skills/builds.js'
`,
  },
  bundle: true,
  globalName: 'sim',
  write: false,
  loader: { '.png': 'empty' },
})
const browser = await chromium.launch()
try {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('http://test.local/**', (r) => r.fulfill({ contentType: 'text/html', body: html }))
  await p.addInitScript(() => {
    localStorage.clear()
    window.requestAnimationFrame = () => 0
    HTMLImageElement.prototype.decode = () => new Promise(() => {})
    CanvasRenderingContext2D.prototype.drawImage = () => {}
  })
  const variants = process.argv.includes('--paths') ? ['base', 'left', 'right', 'swap'] : ['base']
  for (const stage of variants.length > 1 ? [12] : [1, 6, 9, 12, 15])
    for (const b of builds)
      for (const variant of variants) {
        if (variant === 'swap' && b.id === 2) continue
        const runs = []
        for (const seed of [73, 521, 1234]) {
          await p.goto('http://test.local/')
          await p.addScriptTag({ content: outputFiles[0].text })
          runs.push(
            await p.evaluate(
              ({ stage, id, seed, variant }) => {
                const b = sim.builds[id - 1],
                  page = sim.trialPage(b)
                s.book.pages[0] = page
                s.mode = b.mode
                s.stage = stage
                s.auto = true
                if (stage > 1) {
                  s.forge = stage === 6 ? 6 : 10
                  s.book.lv.fill(stage === 6 ? 2 : 3)
                  s.gear = [2, 5, 6, 14, 16, 17, 18, 15]
                  s.gear.forEach((j, i) => {
                    s.copies[j] = {
                      base: j,
                      set: i < (stage === 6 ? 4 : 6) ? id : (id % 6) + 1,
                      traits: [[5, 1], [0, 2], [1, 20], ...([2, 14].includes(j) ? [[3, 1]] : [])],
                    }
                  })
                }
                if (variant === 'left' || variant === 'right')
                  page.paths.fill(variant === 'left' ? 1 : 2)
                if (variant === 'swap' && id !== 2) {
                  if (page.a.includes(2))
                    page.a[page.a.indexOf(2)] = [3, 4, 1, 7].find((i) => !page.a.includes(i))
                  else page.a[2] = 2
                }
                function start(boss) {
                  let r = seed
                  Math.random = () => (r = (Math.imul(1664525, r) + 1013904223) >>> 0) / 4294967296
                  sim.runtime.cool.fill(0)
                  s.hp = sim.max()
                  sim.spawn(boss)
                }
                start(false)
                for (let i = 0; i < 3750; i++) sim.step(0.016)
                const kills = s.total
                start(true)
                for (let i = 0; i < 4000 && !sim.result; i++) sim.step(0.016)
                const r = sim.result,
                  t = r.stats
                return {
                  kills,
                  win: +r.win,
                  seconds: +r.elapsed,
                  dps: t.dps,
                  taken: t.taken,
                  heal: t.healing,
                  extra: t.sources[b.source] || 0,
                  blocked: t.heavyBlocked || 0,
                  heavy: t.heavy || 0,
                }
              },
              { stage, id: b.id, seed, variant },
            ),
          )
        }
        const avg = Object.fromEntries(
          Object.keys(runs[0]).map((k) => [
            k,
            +(runs.reduce((v, r) => v + r[k], 0) / runs.length).toFixed(1),
          ]),
        )
        assert.ok(avg.dps > 0 && avg.seconds <= 60 && avg.heavy >= avg.blocked)
        console.log(stage, b.name, variant, JSON.stringify(avg))
      }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
