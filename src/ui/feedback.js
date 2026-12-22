import { reduceFX } from '../combat/motion.js'
import { s } from '../core/save.js'
import { runtime } from '../core/session.js'
import { $ } from './dom.js'
function toast(v, kind = '', delta = 0) {
  const box = $('#toast')
  const selected = kind && runtime.page === 1 && $('#cells .selected')
  const nearBottom =
    selected &&
    selected.getBoundingClientRect().bottom >
      $('#cells').getBoundingClientRect().bottom - $('#cells').clientHeight * 0.24
  box.classList.toggle('aboveSelection', Boolean(nearBottom))
  box.getAnimations?.().forEach((a) => a.cancel())
  box.dataset.kind = kind
  box.textContent = v
  if (kind) {
    if (kind !== 'info') beep(kind === 'error' ? 155 : kind === 'gain' ? 960 : 720)
    if (delta) {
      const split = v.lastIndexOf(' · '),
        action = v.slice(0, split),
        diff = v.slice(split + 3)
      const amount = document.createElement('strong')
      amount.className = delta < 0 ? 'down' : 'up'
      amount.textContent = diff
      box.replaceChildren(action + ' · ', amount)
      if (!reduceFX.matches)
        amount.animate?.(
          [
            { translate: '0 6px', opacity: 0.25 },
            { translate: '0 0', opacity: 1 },
          ],
          280,
        )
    }
    if (!reduceFX.matches)
      box.animate?.(
        kind === 'error'
          ? [0, -4, 4, -2, 2, 0].map((x) => ({ translate: x + 'px 0' }))
          : [
              { opacity: 0.4, translate: '0 6px' },
              { opacity: 1, translate: '0 0' },
            ],
        kind === 'error' ? 250 : 150,
      )
  }
  clearTimeout(runtime.tid)
  runtime.tid = setTimeout(() => (box.textContent = ''), kind ? 1600 : 2200)
}
const menuButtons = ':is(#role,#pack,#school,#town,#world,dialog) button:enabled'
const inMenu = () => [0, 1, 3, 4, 9].includes(runtime.page)
document.addEventListener(
  'click',
  (event) => {
    if (inMenu() && event.target.closest(menuButtons) && $('#toast').dataset.kind)
      $('#toast').textContent = ''
  },
  true,
)
document.addEventListener('pointerdown', (e) => {
  if (window.AudioContext) {
    runtime.audio ??= new AudioContext()
    runtime.audio.resume()
    if (inMenu() && e.target.closest(menuButtons) && !e.target.closest('#cells')) beep(425)
  }
})
function beep(f) {
  if (!runtime.audio || !s.sound) return
  let o = runtime.audio.createOscillator(),
    g = runtime.audio.createGain()
  o.frequency.value = f
  o.frequency.exponentialRampToValueAtTime(f * 0.55, runtime.audio.currentTime + 0.11)
  g.gain.value = 0.045
  g.gain.exponentialRampToValueAtTime(0.001, runtime.audio.currentTime + 0.13)
  o.connect(g).connect(runtime.audio.destination)
  o.start()
  o.stop(runtime.audio.currentTime + 0.14)
}
export { beep, toast }
