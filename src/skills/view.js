import { crest, stylesBySource } from '../ui/insignia.js'
import { resetInactiveBuild } from '../combat/effects.js'
import { showRole } from '../character/panel.js'
import { leaveTrial } from './guide.js'
import { tags } from './builds.js'
import { s } from '../core/save.js'
import { skillState } from '../core/session.js'
import { D, $ } from '../ui/dom.js'
import { icon } from '../ui/action-icon.js'
import { toast } from '../ui/feedback.js'
import { save } from '../core/persistence.js'
import { names, coin } from '../ui/navigation.js'
import {
  plan,
  currentBuild,
  skillPic,
  book,
  level,
  plans,
  types,
  delay,
  desc,
  shockText,
  fee,
  branches,
  evo,
  pathText,
  rules,
} from './model.js'
function skillBar() {
  resetInactiveBuild()
  document.querySelectorAll('section span').forEach((a, k) => {
    let i = plan().a[k]
    a.previousElementSibling.outerHTML = skillPic(i)
    a.parentNode.setAttribute('aria-label', names[i])
  })
}
function commitSkill() {
  save()
  skillBar()
  paintSkills()
}
function openSkills() {
  D.close()
  skillState.skillTab = 0
  skillState.pick = plan().a[0]
  paintSkills()
}
function switchBook(i) {
  if (!Number.isInteger(i) || i < 0 || i > 2) return
  if (book.id === 3) return leaveTrial(i)
  if (i === book.id) return toast(plans[i] + '方案已生效', 'info')
  book.id = i
  skillState.pick = skillState.skillTab === 1 ? plan().p[0] : plan().a[0]
  commitSkill()
  toast('已切换至' + plans[i] + '方案', 'success')
}
function openType(i) {
  skillState.skillTab = i
  if ((i === 1) !== skillState.pick >= 8) skillState.pick = i === 1 ? plan().p[0] : plan().a[0]
  paintSkills()
}
function selectSpell(i) {
  skillState.pick = i
  paintSkills()
}
function skillDetail(i, equipped) {
  const lv = level(i),
    maxed = lv === 5,
    cost = fee(i),
    passive = i >= 8
  const branch = passive ? '' : evo(i) ? branches[i][evo(i) - 1] : lv < 3 ? '3 级进化' : '可进化'
  const timing = passive ? (equipped ? '被动生效中' : '装备后生效') : '总冷却 ' + delay(i) + ' 秒'
  const header = `<div class="pflex"><strong>${names[i]} <span class="skillTag">${tags[i]}</span> ${branch ? '<small>' + branch + '</small>' : ''}</strong><span>${timing}</span></div>`
  if (skillState.skillTab === 2 && lv >= 3) {
    return (
      header +
      `<div class="spellText">Lv.${lv} · ${desc(i)}</div><div class="paths">${branches[i]
        .map((name, k) => {
          const active = evo(i) === k + 1
          return `<button class="frame ${active ? 'current' : ''}" aria-pressed="${active}" onclick="setPath(${k})">${active ? '✓ ' : ''}${name}<br><small>${pathText[i][k]}</small></button>`
        })
        .join(
          '',
        )}</div><small>${['群攻 / 连斩', '爆发 / 持续', '多挡一次 / 回血', '斩杀 / 群攻', '群攻 / 首领', '控制 / 爆发', '续航 / 爆发', '斩杀 / 频率'][i]} · 仅当前方案 · 免费切换</small>`
    )
  }
  const effect = (n, label) =>
    `<div><span>${label} · Lv.${n}</span><div class="spellText">${desc(i, n, true).replace(/\d+(?:\.\d+)?%?/g, '<strong>$&</strong>')}</div></div>`
  const preview = `<div class="effects">${effect(lv, '当前')}${maxed ? '' : effect(lv + 1, '下一级')}</div>`
  const short = cost > s.gold
  const action = maxed
    ? '已满级'
    : short
      ? '需 ' + cost + ' · 缺 ' + (cost - s.gold) + ' 金币'
      : (s.village.tower ? '折后升级 ' : '升级　') + cost + ' 金币'
  return (
    header +
    preview +
    (i === 4 ? '<small class="shockRule">' + shockText + '</small>' : '') +
    `<div class="pflex"><button class="frame" onclick="slotMenu()">${icon(equipped ? 'switch' : 'plus')}${equipped ? '调整位置' : '装备技能'}</button><button class="gold" onclick="train()" ${maxed || short ? 'disabled' : ''}>${maxed || short ? '' : icon('up')}${action}</button></div>`
  )
}
const shortRules = ['就绪', '血量&lt;60%', '敌人≥2', '重击前', '手动', '智能守护']
function paintSkills() {
  const p = plan(),
    { pick, skillTab } = skillState,
    passive = skillTab === 1
  const list = passive ? p.p : p.a
  $('#sGold').innerHTML =
    coin + ' ' + (s.gold >= 100000 ? Math.floor(s.gold / 10000) + '万' : s.gold.toLocaleString())
  const active = currentBuild()
  $('#plans').innerHTML = plans
    .slice(0, 3)
    .map(
      (name, i) =>
        `<button class="${i === book.id ? 'current' : ''}" aria-pressed="${i === book.id}" onclick="switchBook(${i})">${i === book.id ? '✓ ' : ''}${name}</button>`,
    )
    .join('')
  $('#plans').insertAdjacentHTML(
    'beforeend',
    `<button id="buildButton" class="frame ${book.id === 3 ? 'current' : ''}" onclick="buildGuide()" aria-label="流派搭配">${book.id === 3 ? '✓ ' : ''}流派 ›</button>`,
  )
  $('#sTabs').innerHTML = types
    .map(
      (name, i) =>
        `<button class="${i === skillTab ? 'current' : ''}" aria-pressed="${i === skillTab}" onclick="openType(${i})">${name}</button>`,
    )
    .join('')
  $('#school').style.setProperty('--flow', active ? stylesBySource[active.source][0] : '#ffe3a3')
  $('#sLabel').innerHTML =
    `<strong data-linked="${!!active}">${active ? crest(active.source) + active.name + ' · 生效中' : book.id === 3 ? '流派未激活 · 查看搭配' : passive ? '已装备被动 · 3/3' : '主动槽位 · 4/4'}</strong><button class="frame" data-active="${s.auto}" onclick="rulePanel()">自动施放 · ${s.auto ? '开' : '关'} ›</button>`
  $('#loadout').innerHTML = list
    .map(
      (i, k) => `<button onclick="selectSpell(${i})" class="${pick === i ? 'focus' : ''}">
    ${skillPic(i)}<b>${k + 1}</b><div>${names[i]}</div>${passive ? '' : `<small>序${p.order.indexOf(k) + 1} · ${shortRules[p.rules[i]]}</small>`}
    </button>`,
    )
    .join('')
  $('#library').innerHTML = Array.from({ length: passive ? 6 : 8 }, (_, k) => {
    const i = k + (passive ? 8 : 0),
      equipped = list.includes(i),
      ready = !passive && level(i) >= 3 && !evo(i)
    return `<button data-skill="${i}" class="${pick === i ? 'focus ' : ''}${equipped ? 'equipped' : ''}" aria-pressed="${pick === i}" onclick="selectSpell(${i})">
      <span class="glyph">${skillPic(i)}${equipped ? '<b aria-label="已装备">✓</b>' : ''}${ready ? '<span class="evolve">可进化</span>' : ''}<em>Lv.${level(i)}</em></span>
      <div>${names[i]}</div></button>`
  }).join('')
  $('#sDetail').innerHTML = skillDetail(pick, list.includes(pick))
}
function train() {
  if (level(skillState.pick) >= 5) return
  if (s.gold < fee(skillState.pick)) return toast('金币不足 · 可领取挂机收益', 'error')
  s.gold -= fee(skillState.pick)
  book.lv[skillState.pick]++
  commitSkill()
  const lv = level(skillState.pick)
  toast(
    names[skillState.pick] +
      ' · Lv.' +
      (lv - 1) +
      ' → Lv.' +
      lv +
      (lv === 3 && skillState.pick < 8 ? ' · 可进化' : ''),
    'gain',
  )
}
function setPath(k) {
  if (skillState.pick >= 8 || level(skillState.pick) < 3) return
  if (evo(skillState.pick) === k + 1)
    return toast('当前进化 · ' + branches[skillState.pick][k], 'info')
  plan().paths[skillState.pick] = k + 1
  commitSkill()
  toast('进化已生效 · ' + branches[skillState.pick][k], 'success')
}
function slotMenu() {
  let list = skillState.pick < 8 ? plan().a : plan().p
  showRole(
    plans[book.id] + ' · 装备' + names[skillState.pick],
    list
      .map(
        (i, k) =>
          '<div class=row>' +
          skillPic(i) +
          '<div class=grow>槽位 ' +
          (k + 1) +
          ' · ' +
          names[i] +
          (i === skillState.pick
            ? ''
            : '<small class=sub>→ ' + names[skillState.pick] + '</small>') +
          '</div><button class=frame ' +
          (i === skillState.pick
            ? 'disabled data-active=true>✓ 当前'
            : 'onclick="fitSpell(' +
              k +
              ')">' +
              (list.includes(skillState.pick) ? '互换' : '替换')) +
          '</button></div>',
      )
      .join(''),
  )
}
function fitSpell(k) {
  let list = skillState.pick < 8 ? plan().a : plan().p,
    j = list.indexOf(skillState.pick)
  if (k < 0 || k >= list.length) return
  if (j >= 0) list[j] = list[k]
  list[k] = skillState.pick
  D.close()
  commitSkill()
  toast(names[skillState.pick] + ' · 已装入槽位 ' + (k + 1), 'success')
}
function toggleAuto() {
  s.auto = !s.auto
  save()
  rulePanel()
  toast(s.auto ? '自动施放已开启' : '已切换为手动施放', s.auto ? 'success' : 'info')
}
function rulePanel() {
  paintSkills()
  let p = plan()
  showRole(
    '施放顺序 · ' + plans[book.id],
    '<p>点条件切换，↑ 提高优先级。流派会微调就绪技能的时机。智能守护在重击前 0.65 秒内施放，低于 65% 生命自救（首领战 35%）。</p>' +
      p.order
        .map((k, n) => {
          let i = p.a[k]
          return (
            '<div class=row><div class=grow>' +
            (n + 1) +
            ' · ' +
            names[i] +
            '<small class=sub>槽位 ' +
            (k + 1) +
            '</small>' +
            '</div><button class=frame onclick="cycleRule(' +
            i +
            ')">' +
            rules[p.rules[i]] +
            '</button><button class=frame ' +
            (!n ? 'disabled' : '') +
            ' onclick="raiseRule(' +
            n +
            ')">↑</button></div>'
          )
        })
        .join('') +
      '<button id=autoRule class="frame" aria-pressed="' +
      s.auto +
      '" data-active="' +
      s.auto +
      '" onclick="toggleAuto()">' +
      (s.auto ? '✓ 自动施放已开启 · 点此关闭' : '开启自动施放') +
      '</button>',
  )
}
function cycleRule(i) {
  let p = plan()
  p.rules[i] = (p.rules[i] + 1) % (i === 2 ? 6 : 5)
  save()
  rulePanel()
  toast(names[i] + ' · ' + rules[p.rules[i]], 'success')
}
function raiseRule(n) {
  if (n < 1) return
  let o = plan().order
  ;[o[n], o[n - 1]] = [o[n - 1], o[n]]
  save()
  rulePanel()
  toast(names[plan().a[o[n - 1]]] + ' · 优先级升至 ' + n, 'success')
}
export {
  toggleAuto,
  openSkills,
  skillBar,
  switchBook,
  openType,
  rulePanel,
  selectSpell,
  train,
  setPath,
  slotMenu,
  fitSpell,
  cycleRule,
  raiseRule,
}
