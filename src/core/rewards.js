import { comma } from '../ui/format.js'
import { panel } from '../ui/pages.js'
import { need, max } from '../character/stats.js'
import { $ } from '../ui/dom.js'
import { coin } from '../ui/navigation.js'
import { treasure } from '../ui/sheets.js'
import { visit } from '../camp/view.js'
import { runtime } from './session.js'
import { save } from './persistence.js'
import { toast, beep } from '../ui/feedback.js'
import { s } from './save.js'
function daily() {
  let day = new Date().toDateString()
  if (s.day !== day) {
    s.day = day
    s.fast = 2
  }
}
function quick() {
  daily()
  if (!s.fast) return toast('今日次数已用完')
  s.fast--
  let n = Math.floor(7200 * 0.16 * (1 + s.camp * 0.1))
  s.bank += n * (32 + s.stage * 6)
  s.ex += n * (55 + s.stage * 5)
  save()
  if (runtime.page === 4) visit(4)
  else treasure()
  toast('已加入 2 小时收益')
}

function fly() {
  for (let i = 0; i < 9; i++) {
    let a = document.createElement('div')
    a.innerHTML = coin
    a.style.cssText = 'position:absolute;left:18%;top:75%;z-index:10;pointer-events:none'
    $('main').append(a)
    a.animate(
      [
        { transform: 'translate(0,0)' },
        { transform: 'translate(' + i * 3 + 'cqw,-10cqh)' },
        { transform: 'translate(49cqw,-73cqh)' },
      ],
      { duration: 730, delay: i * 48, easing: 'ease-in' },
    ).onfinish = () => a.remove()
  }
}

function claim() {
  if (!s.bank && !s.ex) return toast('击败怪物后领取收益')
  fly()
  s.kills = 0
  s.drops = []
  let g = s.bank
  s.gold += g
  s.xp += s.ex
  s.bank = s.ex = s.time = 0
  let old = s.lv
  while (s.xp >= need()) {
    s.xp -= need()
    s.lv++
    s.hp = max()
  }
  beep(1350)
  panel(2)
  toast('金币 +' + comma(g) + (s.lv > old ? ' · 升至 Lv.' + s.lv : ''))
  save()
}

export { daily, claim, quick }
