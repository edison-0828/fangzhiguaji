import { showRole } from '../character/panel.js'
import { skillHint } from '../ui/sheets.js'
import { s } from '../core/save.js'
import { skillState } from '../core/session.js'
import { D, $ } from '../ui/dom.js'
import { beep, toast } from '../ui/feedback.js'
import { save } from '../core/persistence.js'
import { names, coin } from '../ui/navigation.js'
import {
  plan,
  skillPic,
  book,
  level,
  plans,
  types,
  delay,
  desc,
  fee,
  branches,
  evo,
  pathText,
  rules,
} from './model.js'
function skillBar() {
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
  beep(740)
}
function openSkills() {
  D.close()
  skillState.skillTab = 0
  skillState.pick = plan().a[0]
  paintSkills()
}
function switchBook(i) {
  book.id = i
  skillState.pick = skillState.skillTab === 1 ? plan().p[0] : plan().a[0]
  commitSkill()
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
function paintSkills() {
  let p = plan(),
    list = skillState.skillTab === 1 ? p.p : p.a,
    num = skillState.skillTab === 1 ? 6 : 8,
    j = list.indexOf(skillState.pick),
    l = level(skillState.pick)
  $('#sGold').innerHTML =
    coin + ' ' + (s.gold >= 100000 ? Math.floor(s.gold / 10000) + '万' : s.gold.toLocaleString())
  $('#plans').innerHTML = plans
    .map(
      (n, i) =>
        '<button class="' +
        (i === book.id ? 'current' : '') +
        '" onclick="switchBook(' +
        i +
        ')">' +
        n +
        '</button>',
    )
    .join('')
  $('#sTabs').innerHTML = types
    .map(
      (n, i) =>
        '<button class="' +
        (i === skillState.skillTab ? 'current' : '') +
        '" onclick="openType(' +
        i +
        ')">' +
        n +
        '</button>',
    )
    .join('')
  $('#sLabel').innerHTML =
    '<strong>◆ ' +
    (skillState.skillTab === 1 ? '已装备被动 · 3/3' : '已装备主动 · 4/4') +
    '</strong><button class=frame onclick="rulePanel()">自动释放 ›</button>'
  $('#loadout').innerHTML = list
    .map(
      (i, k) =>
        '<button onclick="selectSpell(' +
        i +
        ')" class="' +
        (skillState.pick === i ? 'focus' : '') +
        '">' +
        skillPic(i) +
        '<b>' +
        (k + 1) +
        '</b><div>' +
        names[i] +
        '</div></button>',
    )
    .join('')
  $('#library').innerHTML = Array.from({ length: num }, (_, k) => {
    let i = k + (skillState.skillTab === 1 ? 8 : 0)
    return (
      '<button data-skill="' +
      i +
      '" class="' +
      (skillState.pick === i ? 'focus' : '') +
      '" onclick="selectSpell(' +
      i +
      ')">' +
      skillPic(i) +
      (list.includes(i) ? '<b>✓</b>' : '') +
      '<em>Lv.' +
      level(i) +
      '</em><div>' +
      names[i] +
      '</div></button>'
    )
  }).join('')
  $('#sDetail').innerHTML =
    '<div class=pflex><strong>' +
    names[skillState.pick] +
    '　Lv.' +
    l +
    '</strong><small>' +
    (skillState.pick < 8 ? '冷却 ' + delay(skillState.pick) + ' 秒' : '常驻被动') +
    '</small></div><div class=spellText>' +
    desc(skillState.pick) +
    '</div>' +
    (skillState.skillTab === 2
      ? l < 3
        ? '<small>升到 3 级解锁分支，可免费切换</small><button class=gold onclick="train()">升级　' +
          fee(skillState.pick) +
          ' 金币</button>'
        : '<div class=paths>' +
          branches[skillState.pick]
            .map(
              (n, k) =>
                '<button class="frame ' +
                (evo(skillState.pick) === k + 1 ? 'current' : '') +
                '" onclick="setPath(' +
                k +
                ')">' +
                n +
                '<br><small>' +
                pathText[skillState.pick][k] +
                '</small></button>',
            )
            .join('') +
          '</div>'
      : '<small>' +
        skillHint(skillState.pick, l) +
        '</small><div class=pflex><button class=frame onclick="slotMenu()">' +
        (j < 0 ? '装备技能' : '调整位置') +
        '</button><button class=gold onclick="train()" ' +
        (l === 5 ? 'disabled' : '') +
        '>' +
        (l === 5 ? '已满级' : '升级　' + fee(skillState.pick) + ' 金币') +
        '</button></div>')
}
function train() {
  if (level(skillState.pick) >= 5) return
  if (s.gold < fee(skillState.pick)) return toast('金币不足 · 可领取挂机收益')
  s.gold -= fee(skillState.pick)
  book.lv[skillState.pick]++
  commitSkill()
  toast(names[skillState.pick] + ' 升至 ' + level(skillState.pick) + ' 级')
}
function setPath(k) {
  if (skillState.pick >= 8 || level(skillState.pick) < 3) return
  plan().paths[skillState.pick] = k + 1
  commitSkill()
}
function slotMenu() {
  let list = skillState.pick < 8 ? plan().a : plan().p
  showRole(
    names[skillState.pick] + ' · 选择位置',
    list
      .map(
        (i, k) =>
          '<div class=row>' +
          skillPic(i) +
          '<div class=grow>' +
          (k + 1) +
          '　' +
          names[i] +
          '</div><button class=frame ' +
          (i === skillState.pick
            ? 'disabled>当前'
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
}
function rulePanel() {
  let p = plan()
  showRole(
    '自动释放 · ' + plans[book.id],
    '<p>从上到下优先释放。点击条件切换，↑ 提高优先级。智能守护优先抵挡首领重击。生命低于 65% 时自救，首领战中为 35%。</p>' +
      p.order
        .map((k, n) => {
          let i = p.a[k]
          return (
            '<div class=row><div class=grow>' +
            names[i] +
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
      '<button class=gold onclick="s.auto=!s.auto;save();rulePanel()">自动战斗 · ' +
      (s.auto ? '开' : '关') +
      '</button>',
  )
}
function cycleRule(i) {
  let p = plan()
  p.rules[i] = (p.rules[i] + 1) % (i === 2 ? 6 : 5)
  save()
  rulePanel()
}
function raiseRule(n) {
  if (n < 1) return
  let o = plan().order
  ;[o[n], o[n - 1]] = [o[n - 1], o[n]]
  save()
  rulePanel()
}
export {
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
