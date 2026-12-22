import { crest, stylesBySource } from '../ui/insignia.js'
import { pieces } from '../equipment/items.js'
import { book, plan, skillPic, currentBuild, plans } from './model.js'
import { builds, hasSkill, tags, trialPage } from './builds.js'
import { modes, names } from './catalog.js'
import { s } from '../core/save.js'
import { runtime } from '../core/session.js'
import { D } from '../ui/dom.js'
import { openSheet } from '../ui/dialog.js'
import { change } from '../character/panel.js'
import { skillBar } from './view.js'

export function buildGuide(mode = currentBuild()?.id ?? (s.mode || 3)) {
  const b = builds[mode - 1]
  if (runtime.page !== 3 || !b) return
  const active = currentBuild() === b
  const check = (ok, label) => `<span class="${ok ? 'met' : ''}">${ok ? '✓' : '◇'} ${label}</span>`
  const slot = (id) => `<div>${skillPic(id)}<b>${names[id]}</b><small>${tags[id]}</small></div>`
  const rows = (label, list) =>
    `<div class="kitRow"><strong>${label}</strong>${list.map(slot).join('')}</div>`
  const tabs = [builds[2], builds[0], builds[1], builds[3], builds[4], builds[5]]
    .map(
      (v) =>
        `<button class="frame" data-mode="${v.id}" aria-pressed="${b === v}" onclick="buildGuide(${v.id})">${modes[v.mode]} · ${v.name}</button>`,
    )
    .join('')
  const title = book.id === 3 ? '重配试用位' : '启用试用位'
  openSheet(
    '流派搭配',
    `<div id="buildGuide" style="--kit:${stylesBySource[b.source][0]}" data-mode="${mode}">
 <div class="kitTabs">${tabs}</div>
 <div class="kitIntro">${skillPic(b.core[0])}<div><strong>${crest(b.source)}${b.name} · ${b.set}套</strong><small data-active="${active}">${active ? '✓ 已激活' : s.mode === b.mode && b.core.every((id) => hasSkill(plan(), id)) ? '首技能顺位靠后' : '未激活'}</small><div>${pieces(b.id) >= 4 && b.id === 3 ? b.text.replace('3 次', '4 次') : pieces(b.id) >= 4 && b.id === 5 ? b.text.replace('30%', '50%') : b.text}</div></div></div>
 <div class="kitChecks"><strong>激活条件</strong>${check(s.mode === b.mode, modes[b.mode])}${b.core.map((id) => check(hasSkill(plan(), id), names[id])).join('')}</div>
 ${rows('主动', b.a)}${rows('被动', b.p)}
 <div class="kitTip">${b.tip}</div>
 <div class="kitNote">${book.id === 3 ? '将覆盖当前试用位。' : ''}切换为${modes[b.mode]}，保留原三套方案。点原方案退出试用。</div>
 <div class="kitActions"><button class="frame subtle" onclick="dismissSheet()">关闭</button><button class="gold" data-apply="${mode}" onclick="tryBuild(${mode})">${title} · ${modes[b.mode]}</button></div></div>`,
  )
}
export function tryBuild(mode) {
  const b = builds[mode - 1]
  if (
    !b ||
    runtime.page !== 3 ||
    !D.open ||
    D.querySelector('[data-apply]')?.dataset.apply !== String(mode)
  )
    return
  change(() => {
    if (book.id !== 3) book.returnMode = s.mode
    book.pages[3] = trialPage(b)
    book.id = 3
    s.mode = b.mode
    skillBar()
  }, b.name + '已激活')
}
export function leaveTrial(id) {
  change(
    () => {
      s.mode = book.returnMode ?? s.mode
      delete book.returnMode
      book.pages.length = 3
      book.id = id
      skillBar()
    },
    '已返回' + plans[id] + '方案',
  )
}
