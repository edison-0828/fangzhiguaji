import { chromium } from 'playwright'
import { stat } from 'node:fs/promises'
const target = process.env.GAME_URL || 'http://127.0.0.1:5174/'
const duration = Number(process.env.BATTLE_SECONDS || 60)
const cpu = Number(process.env.CPU_RATE || 1)
const low = process.env.LOW_FX === '1'
const samples = []
const report = {
  cpu,
  low,
  url: target,
  bytes: (await stat('dist/index.html')).size,
  coldMs: samples,
}
for (let i = 0; i < 3; i++) {
  const b = await chromium.launch()
  try {
    report.chromium = b.version()
    const p = await b.newPage({
      viewport: { width: 390, height: 844 },
      isMobile: true,
      hasTouch: true,
    })
    const session = await p.context().newCDPSession(p)
    await session.send('Emulation.setCPUThrottlingRate', { rate: cpu })
    await p.emulateMedia({ reducedMotion: low ? 'reduce' : 'no-preference' })
    const errors = []
    p.on('pageerror', (err) => errors.push(err.message))
    await p.addInitScript(() => {
      const clear = CanvasRenderingContext2D.prototype.clearRect
      window.framesAt = []
      CanvasRenderingContext2D.prototype.clearRect = function (...args) {
        if (this.canvas.parentElement?.id === 'scene' && args[2] === 400)
          framesAt.push(performance.now())
        return clear.apply(this, args)
      }
    })
    await p.goto(target, { timeout: 90000, waitUntil: 'domcontentloaded' })
    await p.waitForFunction(() => framesAt.length > 0 && document.querySelector('#portrait canvas'))
    samples.push(
      await p.evaluate(() => {
        document.querySelector('footer button:nth-child(4)').click()
        if (document.querySelector('#school').hidden || !document.querySelector('#library button'))
          throw Error('技能页未就绪')
        const ms = Math.round(performance.now())
        document.querySelector('footer button:nth-child(3)').click()
        return ms
      }),
    )
    if (i === 2) {
      report.medianMs = [...samples].sort((a, b) => a - b)[1]
      await p.evaluate((low) => {
        s.lowFX = low
      }, low)
      if (process.env.PERF_KIT)
        await p.evaluate((id) => {
          panel(3)
          buildGuide(id)
          tryBuild(id)
          panel(2)
        }, Number(process.env.PERF_KIT))
      await p.waitForTimeout(1500)
      await p.evaluate(() => {
        framesAt.length = 0
      })
      await p.waitForTimeout(duration * 1000)
      report.battle = await p.evaluate(() => {
        const gaps = framesAt
          .slice(1)
          .map((t, i) => t - framesAt[i])
          .sort((a, b) => a - b)
        return {
          seconds: +((framesAt.at(-1) - framesAt[0]) / 1000).toFixed(1),
          fps: +((1000 * gaps.length) / (framesAt.at(-1) - framesAt[0])).toFixed(1),
          p95ms: +gaps[Math.floor(gaps.length * 0.95)].toFixed(1),
          kills: JSON.parse(render_game_to_text()).total,
        }
      })
    }
    if (errors.length) throw Error(errors.join('\n'))
  } finally {
    await b.close()
  }
}
console.log(JSON.stringify(report))
