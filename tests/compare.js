// Run paired simulations in the actual engine. Only this test bundle can bypass synergies.
import { build } from 'esbuild'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import { builds } from '../src/skills/builds.js'
import assert from 'node:assert/strict'
const gearTest = process.argv.includes('--gear')
const pageTemplate = await readFile('src/page.html', 'utf8')
const { outputFiles } = await build({
  stdin: {
    resolveDir: process.cwd(),
    contents: `
 import './src/bootstrap.js'
 export {step} from './src/combat/tick.js'
 export {spawn,result} from './src/combat/encounter.js'
 export {runtime,encounter} from './src/core/session.js'
 export {power} from './src/equipment/rating.js'
 export {max} from './src/character/stats.js'
 export {builds,trialPage} from './src/skills/builds.js'
 `,
  },
  bundle: true,
  write: false,
  globalName: 'sim',
  loader: { '.png': 'empty' },
  plugins: [
    {
      name: 'control',
      setup(b) {
        b.onResolve({ filter: /^\.\/builds\.js$/ }, (args) =>
          args.importer.endsWith('model.js') ? { path: 'control', namespace: 'test' } : undefined,
        )
        b.onLoad({ filter: /.*/, namespace: 'test' }, () => ({
          resolveDir: process.cwd(),
          contents: `
     import {activeBuild as check} from './src/skills/builds.js'
     export const activeBuild=(...args)=>window.control?null:check(...args)
   `,
        }))
      },
    },
  ],
})
const browser = await chromium.launch()
try {
  const p = await browser.newPage({ reducedMotion: 'reduce' })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.route('http://test.local/**', (r) =>
    r.fulfill({ contentType: 'text/html', body: pageTemplate }),
  )
  await p.addInitScript(() => {
    localStorage.clear()
    window.requestAnimationFrame = () => 0
    HTMLImageElement.prototype.decode = () => new Promise(() => {})
    CanvasRenderingContext2D.prototype.drawImage = () => {}
  })
  for (const b of builds) {
    let baseline
    for (const control of [true, false]) {
      const rows = []
      for (const seed of [1234, 73, 521, 611, 920]) {
        await p.goto('http://test.local/')
        await p.addScriptTag({ content: outputFiles[0].text })
        rows.push(
          await p.evaluate(
            ({ mode, id, control, seed, gearTest }) => {
              window.control = !gearTest && control
              if (gearTest) {
                // The alternative shield rolls +2 more attack, but breaks the six-piece tier.
                s.forge = 6
                s.gear = [2, 5, 6, 14, 16, 17, 18, 15]
                s.gear.forEach((j, i) => {
                  s.copies[j] = {
                    base: j,
                    set: i < (control ? 5 : 6) ? id : (id % 6) + 1,
                    traits: [
                      [5, 1],
                      [0, control && i === 5 ? 4 : 2],
                      [1, 20],
                      ...([2, 14].includes(j) ? [[3, 1]] : []),
                    ],
                  }
                })
              }
              const init = () => {
                let rand = seed
                Math.random = () =>
                  (rand = (Math.imul(1664525, rand) + 1013904223) >>> 0) / 4294967296
                s.mode = mode
                s.stage = gearTest ? 6 : 1
                s.hp = sim.max()
                s.auto = true
                s.count = 5
                s.total = 0
                s.book.pages[0] = sim.trialPage(sim.builds[id - 1])
                sim.runtime.cool.fill(0)
              }
              init()
              sim.spawn()
              for (let i = 0; !gearTest && i < 7500; i++) sim.step(0.016)
              const kills = s.total
              init()
              sim.spawn(true)
              for (let i = 0; i < 4000 && !sim.result; i++) sim.step(0.016)
              const r = sim.result
              return {
                ...(gearTest ? { power: sim.power() } : { kills }),
                win: +r.win,
                time: +r.elapsed,
                dps: r.stats.dps,
                taken: r.stats.taken,
                extra: r.stats.sources[sim.builds[id - 1].source] || 0,
              }
            },
            { mode: b.mode, id: b.id, control, seed, gearTest },
          ),
        )
      }
      const avg = Object.fromEntries(
        Object.keys(rows[0]).map((k) => [
          k,
          +(rows.reduce((a, r) => a + r[k], 0) / rows.length).toFixed(2),
        ]),
      )
      if (gearTest) {
        assert.equal(avg.win, 1)
        if (control) baseline = avg
        else {
          assert.ok(avg.power > baseline.power, b.name)
          assert.ok(avg.dps > baseline.dps, b.name)
        }
        console.log(b.name, control ? '5+3' : '6+2', JSON.stringify(avg))
      } else {
        assert.equal(avg.extra === 0, control)
        console.log(b.name, control ? '未启用' : '已启用', avg)
      }
    }
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
