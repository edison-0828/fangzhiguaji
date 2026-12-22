import { s } from '../core/save.js'
import { runtime } from '../core/session.js'
import { $ } from './dom.js'
function toast(v) {
  $('#toast').textContent = v
  clearTimeout(runtime.tid)
  runtime.tid = setTimeout(() => ($('#toast').textContent = ''), 2200)
}
document.addEventListener('pointerdown', () => {
  if (window.AudioContext) {
    runtime.audio ??= new AudioContext()
    runtime.audio.resume()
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
