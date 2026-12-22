import { s } from '../core/save.js'
import { runtime } from '../core/session.js'
import { builds } from '../skills/builds.js'
import { skillPic, currentBuild } from '../skills/model.js'
import { modes } from '../skills/catalog.js'
import { tierRequirement } from './rating.js'
import { setInfo, tierText } from './traits.js'
import { crest } from '../ui/insignia.js'
import { pieces, setOf } from './items.js'
import { eq, slots } from './catalog.js'
import { openSheet } from '../ui/dialog.js'
import { D } from '../ui/dom.js'
import { paintMap, showDrops } from '../world/map.js'
import { save } from '../core/persistence.js'
import { toast } from '../ui/feedback.js'

export function focusPanel(id = s.focusSet || currentBuild()?.id || 1) {
  const b = setInfo(id)
  if (!b || runtime.page !== 9) return
  const count = pieces(id)
  const have = new Set(s.bag.filter((j) => setOf(j) === id).map((j) => eq[j][1]))
  const buttons = builds
    .map(
      (t) =>
        `<button class="frame" data-set="${t.id}" aria-pressed="${id === t.id}" onclick="focusPanel(${t.id})">${skillPic(t.core[0])}<span>${crest(t.source)}${t.set}套 ${s.focusSet === t.id ? '✓' : ''}<small>${t.name}</small></span></button>`,
    )
    .join('')
  openSheet(
    '套装追踪',
    `<div id="tracker">
 <div class="setGrid">${buttons}</div>
 <div class="setPreview"><strong>${modes[b.mode]} · ${b.name}　${count} 件穿戴</strong>
 ${tierText(id)
   .map((text, i) => {
     const n = 2 * i + 2,
       need = tierRequirement(id, n),
       on = count >= n && !need
     return `<small class="${on ? 'up' : ''}">${on ? '✓' : '◇'} ${n} 件 · ${text}${need ? '（' + need + '）' : ''}</small>`
   })
   .join('')}</div>
 <div class="collected">${slots.map((n, i) => `<span class="${have.has(i) ? 'up' : ''}">${have.has(i) ? '✓' : '◇'} ${n}</span>`).join('')}</div>
 <p>每 7 只普通怪掉 1 件。追踪后，稀有及以上必属目标套装，首领仍掉本区传说。</p>
 <div class="gearActions"><button class="frame" onclick="showDrops()">返回图鉴</button><button id="trackSet" class="${s.focusSet === id ? 'frame' : 'gold'}" onclick="setFocus(${s.focusSet === id ? 0 : id})">${s.focusSet === id ? '取消追踪' : '追踪' + b.set + '套'}</button></div></div>`,
  )
}
export function setFocus(id) {
  if (runtime.page !== 9 || !D.open || !D.querySelector('#tracker') || (id !== 0 && !setInfo(id)))
    return
  s.focusSet = id
  save()
  D.close()
  paintMap()
  toast(id ? '已追踪 · ' + setInfo(id).set + '套' : '已恢复随机套装', 'success')
}
