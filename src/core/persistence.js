import { idleReward, accrueRest } from './yield.js'
import { comma, timeText } from '../ui/format.js'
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
  if (result) accrueRest(s, result.rest, sec)
  else if (sec >= 60) {
    const { gold: g, xp: x } = idleReward(sec, s.stage, s.camp)
    s.bank += g
    s.ex += x
    s.time += sec
    rewards.offline =
      '<p>离线 ' +
      timeText(sec) +
      ' · 最多 12 小时</p><div class=note>本次离线新增　金币 +' +
      comma(g) +
      '　经验 +' +
      comma(x) +
      '</div><p>合计可领　金币 ' +
      comma(s.bank) +
      '　经验 ' +
      comma(s.ex) +
      '</p>'
    panel(6)
  }
  save()
}
export { save, resume }
