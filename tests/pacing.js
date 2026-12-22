// Exercise the actual combat tick without paying for a rendered frame every 16 ms.
import { chromium } from 'playwright'
import { build } from 'esbuild'
import { readFile } from 'node:fs/promises'
const pageTemplate = await readFile('src/page.html', 'utf8')
const { outputFiles } = await build({
  stdin: {
    contents: `
 import './src/bootstrap.js'
 export {step} from './src/combat/tick.js'
 export {result} from './src/combat/encounter.js'
 export {runtime} from './src/core/session.js'
 export {cost} from './src/equipment/upgrade.js'
 export {eq} from './src/equipment/catalog.js'
 export {assess} from './src/equipment/rating.js'
 export {isPrime,slotsUsed} from './src/equipment/items.js'
 export {atk} from './src/character/stats.js'
`,
    resolveDir: process.cwd(),
  },
  globalName: 'sim',
  bundle: true,
  write: false,
  loader: { '.png': 'empty' },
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
  console.log(
    'seed / strategy / first boss (s) / bag full (s, 0=never) / wins / rows: minutes, stage, level, forge, attack, kills, losses, bank, unclaimed XP',
  )
  for (const seed of [1234, 73, 521])
    for (const style of ['idle', 'active', 'quick', 'focus']) {
      await p.goto('http://test.local/')
      await p.addScriptTag({ content: outputFiles[0].text })
      const report = await p.evaluate(
        ({ style, seed }) => {
          Math.random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
          const tracking = style === 'focus'
          if (tracking) {
            s.focusSet = 3
            style = 'idle'
          }
          let six = 0,
            eight = 0
          let rows = [],
            wins = 0,
            fails = 0,
            nextTry = 0,
            full = 0,
            first = 0
          const manage = () => {
            if (s.bank || s.ex) claim()
            for (const id of s.bag) if (sim.assess(id).recommended) equip(sim.eq[id][1], id)
            while (s.gold >= sim.cost()) townAct(2)
          }
          if (style === 'quick') {
            quick()
            quick()
          }
          if (style !== 'idle') manage()
          for (let sec = 1; sec <= 1800; sec++) {
            if (style !== 'idle' && !sim.runtime.e.b && s.count === 5 && sec >= nextTry) challenge()
            for (let ms = 0; ms < 1000; ms += 16) sim.step(Math.min(16, 1000 - ms) / 1000)
            if (tracking && !eight) {
              const wornSlots = new Set(
                s.bag.filter((j) => s.copies[j]?.set === s.focusSet).map((j) => sim.eq[j][1]),
              )
              if (!six && wornSlots.size >= 6) six = sec
              if (wornSlots.size === 8) eight = sec
            }
            if (sim.result) {
              if (sim.result.win) {
                wins++
                first ||= sec
              } else {
                fails++
                nextTry = sec + 60
              }
              continueFight(false)
            }
            if (sim.slotsUsed() >= s.capacity) full ||= sec
            if (style !== 'idle' && sec % 60 === 0 && !sim.runtime.e.b) manage()
            if ([60, 300, 600, 1200, 1800].includes(sec))
              rows.push([sec / 60, s.stage, s.lv, s.forge, sim.atk(), s.total, fails, s.bank, s.ex])
          }
          return {
            first,
            full,
            wins,
            rows,
            ...(tracking ? { six, eight } : {}),
            used: sim.slotsUsed(),
            prime: s.bag.filter(sim.isPrime).length,
          }
        },
        { style, seed },
      )
      console.log(seed, style, JSON.stringify(report))
    }
  if (errors.length) throw Error(errors[0])
} finally {
  await browser.close()
}
