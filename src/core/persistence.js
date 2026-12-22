import { panel } from '../ui/pages.js'
import { result } from '../combat/encounter.js'
import { toast } from '../ui/feedback.js'
import { runtime, rewards } from './session.js'
import { s } from './save.js'
import { accrue } from '../camp/model.js'
function save() {
  accrue()
  s.skillTimers = runtime.cool
  s.last = Date.now()
  try {
    localStorage.forestV1 = JSON.stringify(s)
  } catch {
    toast('当前环境无法保存进度')
  }
}
function resume() {
  accrue()
  let sec = Math.min(43200, Math.floor((Date.now() - s.last) / 1000))
  if (sec >= 60 && !result) {
    let n = Math.floor(sec * 0.16 * (1 + s.camp * 0.1)),
      g = n * (32 + s.stage * 6),
      x = n * (55 + s.stage * 5)
    s.bank += g
    s.ex += x
    s.time += sec
    rewards.offline =
      '<p>离线 ' + Math.floor(sec / 60) + ' 分钟<br>金币 +' + g + '　经验 +' + x + '</p>'
    panel(6)
  }
  save()
}
export { save, resume }
