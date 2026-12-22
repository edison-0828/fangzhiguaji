import { afterClaim, idleReward } from './yield.js'
import { reduceFX } from '../combat/motion.js'
import { comma } from '../ui/format.js'
import { panel } from '../ui/pages.js'
import { max } from '../character/stats.js'
import { $ } from '../ui/dom.js'
import { coin } from '../ui/navigation.js'
import { treasure } from '../ui/sheets.js'
import { visit } from '../camp/view.js'
import { runtime } from './session.js'
import { save } from './persistence.js'
import { toast } from '../ui/feedback.js'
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
  if (!s.fast) return toast('今日次数已用完', 'error')
  s.fast--
  const reward = idleReward(7200, s.stage, s.camp)
  s.bank += reward.gold
  s.ex += reward.xp
  save()
  if (runtime.page === 4) visit(4)
  else treasure()
  toast('已加入 2 小时收益', 'gain')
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
  if (!reduceFX.matches) fly()
  s.kills = 0
  s.drops = []
  const { lv, xp } = afterClaim(s)
  const old = s.lv,
    g = s.bank,
    experience = s.ex
  s.gold += g
  s.lv = lv
  s.xp = xp
  s.bank = s.ex = s.time = 0
  if (lv > old) s.hp = max()
  panel(2)
  toast(
    '金币 +' + comma(g) + ' · 经验 +' + comma(experience) + (lv > old ? ' · Lv.' + lv : ''),
    'gain',
  )
  save()
}

export { daily, claim, quick }
