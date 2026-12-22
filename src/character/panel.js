import { power, armor, speedRate, assess, rating, tierRequirement } from '../equipment/rating.js'
import { resetInactiveBuild } from '../combat/effects.js'
import { iconForStat } from './stat-icons.js'
import { unitFor } from '../equipment/state.js'
import { signed, tone } from '../equipment/comparison.js'
import { forgeMessage } from '../equipment/progression.js'
import { panel } from '../ui/pages.js'
import { icon } from '../ui/action-icon.js'
import { toast } from '../ui/feedback.js'
import { save } from '../core/persistence.js'
import { encounter, runtime } from '../core/session.js'
import { cost, forgeShortfall } from '../equipment/upgrade.js'
import { statInfo } from '../ui/sheets.js'
import { openSheet } from '../ui/dialog.js'
import { comma } from '../ui/format.js'
import { modes } from '../ui/navigation.js'
import { setInfo, tierText } from '../equipment/traits.js'
import { equippedBase, bonus, pieces, setOf, modText } from '../equipment/items.js'
import { wardrobe, hero } from './wardrobe.js'
import { baseId } from '../equipment/state.js'
import { relicArt } from './relic-art.js'
import { crest } from '../ui/insignia.js'
import { eq, colors, rank, tiles, slots, affix, grades } from '../equipment/catalog.js'
import { world } from '../world/model.js'
import { town, home } from '../camp/model.js'
import { pack } from '../equipment/state.js'
import { $, D } from '../ui/dom.js'
import { pass, eff, school, fireRatio } from '../skills/model.js'
import { stat, atk, crit, max, need } from './stats.js'
import { s } from '../core/save.js'
const points = () => Math.max(0, s.lv - 25 - s.talent.reduce((a, b) => a + b, 0))
let sub = 0,
  role = $('#role'),
  rc = $('#hero').getContext('2d')
function nav(i) {
  $('article').dataset.page = i
  document.querySelectorAll('footer button').forEach((b, j) => {
    const active = j === (i < 5 ? i : 2)
    b.classList.toggle('sel', active)
    if (active) b.setAttribute('aria-current', 'page')
    else b.removeAttribute('aria-current')
  })
  role.hidden = i !== 0
  pack.hidden = i !== 1
  school.hidden = i !== 3
  town.hidden = i !== 4
  world.hidden = i !== 9
}
function item(j, label = '') {
  const art = relicArt(baseId(j))
  if (art)
    return `<div class="item heirloom" style="--q:${colors[rank[j]]}"><img class="weaponArt" alt="" src="${art}">${label ? '<span>' + label + '</span>' : ''}</div>`
  if (eq[j]?.[1] === 0) {
    let sprite = wardrobe.weaponIcon(j)
    if (sprite)
      return (
        '<div class=item style="--q:' +
        colors[rank[j]] +
        '"><img class=weaponArt src="' +
        sprite +
        '">' +
        (label ? '<span>' + label + '</span>' : '') +
        '</div>'
      )
  }
  let n = tiles[j]
  return (
    '<div class=item style="--q:' +
    colors[rank[j]] +
    '"><i style="background-position:' +
    ((n % 4) * 100) / 3 +
    '% ' +
    (Math.floor(n / 4) * 100) / 3 +
    '%"></i>' +
    (label ? '<span>' + label + '</span>' : '') +
    '</div>'
  )
}
function details() {
  let lvl = s.lv - 28
  return [
    [
      '生命',
      max(),
      '基础 2000 · 词缀、套装与宝石 +' +
        bonus(1) +
        ' · 等级 +' +
        lvl * 100 +
        ' · 胸甲 +' +
        stat(1) +
        ' · 头盔 +' +
        stat(3) +
        ' · 坚韧 +' +
        s.talent[1] * 80 +
        ' · 职业 +' +
        (s.mode == 2 ? 750 : 0),
    ],
    [
      '攻击',
      atk(),
      '基础 144 · 伙伴 +' +
        (home.buddy === 2 ? 25 : 0) +
        ' · 被动 +' +
        (pass(8) ? eff(8) : 0) +
        ' · 词缀、套装与宝石 +' +
        bonus(0) +
        ' · 等级 +' +
        lvl * 10 +
        ' · 武器 +' +
        stat(0) +
        ' · 手套 +' +
        stat(6) +
        ' · 强化 +' +
        s.forge * 24 +
        ' · 力量 +' +
        s.talent[0] * 8,
    ],
    [
      '暴击率',
      crit() + '%',
      '基础 10% · 伙伴 +' +
        (home.buddy === 0 ? 5 : 0) +
        '% · 被动 +' +
        (pass(13) ? eff(13) : 0) +
        '% · 词缀与套装 +' +
        bonus(2) +
        '% · 戒指 +' +
        stat(2) +
        '% · 剑圣 +' +
        (s.mode == 0 ? 20 : 0) +
        '% · 精准 +' +
        s.talent[2] +
        '% · 上限 85%',
    ],
    [
      '攻速',
      speedRate() + '%',
      '普攻间隔 1 秒 · 剑圣 +' +
        (s.mode === 0 ? 8 : 0) +
        '% · 战靴与词缀 +' +
        stat(7) +
        '% · 当前间隔 ' +
        (100 / speedRate()).toFixed(2) +
        ' 秒',
    ],
    [
      '减伤',
      armor() + '%',
      '被动 +' +
        (pass(10) ? eff(10) : 0) +
        '% · 副手与词缀 +' +
        stat(5) +
        '% · 铁卫 +' +
        (s.mode == 2 ? 35 : 0) +
        '%',
    ],
    ['吸血', stat(4) + '%', '项链与词缀提供普攻吸血，按实际扣除的敌方生命恢复。'],
    ['暴击伤害', equippedBase(7) ? '230%' : '200%', '普攻暴击基础倍率 200%，王冠之剑额外 +30%。'],
    [
      '灼烧倍率',
      fireRatio() + '%',
      '每次灼烧造成对应比例的攻击伤害，炎刃基础 100%，灼烧实伤回血 4%，炽焰之心额外加成。',
    ],
    ['反伤', s.mode == 2 ? 150 : 0, '铁卫每次被攻击时反击 150 点伤害。'],
    ['强化攻击', '+' + s.forge * 24, '武器栏每级增加 24 攻击，换剑后保留。'],
    ['离线加成', s.camp * 10 + '%', '营地的篝火每级增加 10% 离线收益。'],
    ['累计击败', s.total, '统计在线击败的普通怪物与首领。'],
  ]
}
function props(i) {
  sub = i
  $('#props').innerHTML =
    ['基础属性', '进阶属性']
      .map(
        (n, j) =>
          '<button class="' +
          (j == i ? 'active' : '') +
          '" aria-pressed="' +
          (j === i) +
          '" onclick="props(' +
          j +
          ')">' +
          n +
          '</button>',
      )
      .join('') +
    details()
      .slice(6 * i, 6 * i + 6)
      .map(
        ([n, v], j) =>
          '<button onclick="info(' +
          (j + 6 * i) +
          ')"><em>' +
          (i === 0 ? iconForStat(j) : '') +
          n +
          '</em><strong>' +
          v +
          '</strong></button>',
      )
      .join('')
}
export function showPower() {
  const { total, output, survival, build } = rating()
  const groups = [...new Set(s.gear.map(setOf).filter(Boolean))].sort(
    (a, b) => pieces(b) - pieces(a),
  )
  const cards = groups
    .map((id) => {
      const n = pieces(id),
        b = setInfo(id)
      return `<div class="setPreview"><strong>${crest(b.source)}${b.set}套 · ${n} 件　${build === b ? '✓ ' : ''}${b.name}</strong>
 ${tierText(id)
   .map((t, i) => {
     const need = (i + 1) * 2,
       ready = n >= need,
       missing = tierRequirement(id, need)
     return (
       '<small class="' +
       (ready && !missing ? 'up' : '') +
       '">' +
       (ready && !missing ? '✓' : '◇') +
       ' ' +
       need +
       ' 件 · ' +
       t +
       (missing ? '（' + missing + '）' : '') +
       '</small>'
     )
   })
   .join('')}</div>`
    })
    .join('')
  showRole(
    '战力详情',
    `<div class="powerPanel"><div class="scoreSplit"><div>输出评分<b>${comma(output)}</b></div><div>生存评分<b>${comma(survival)}</b></div></div>
 <div class="ratingBox"><strong>${build?.name || '未激活流派'}</strong>综合战力 ${comma(total)}</div>
 ${cards || '<p>尚未穿戴套装，可在世界地图的掉落图鉴中追踪。</p>'}
 <small>输出按攻击、攻速、暴击和技能联动估算，生存计入生命、减伤、吸血和防守效果。实战表现还受敌人和施放时机影响。</small></div>`,
  )
}
function viewRole() {
  wardrobe.portrait()
  D.close()
  const spec = rating().build
  $('#summary').innerHTML =
    '<div>凛 Lv.' +
    s.lv +
    ' · ' +
    modes[s.mode] +
    (spec ? '<small class="roleSpec">' + crest(spec.source) + spec.name + '</small>' : '') +
    '</div><button aria-label="战力详情" onclick="showPower()"><strong>战力 ' +
    comma(power()) +
    ' ›</strong></button><div class=bar><b style="width:' +
    (100 * s.xp) / need() +
    '%"></b><span>EXP　' +
    s.xp +
    ' / ' +
    comma(need()) +
    '</span></div>'
  document
    .querySelectorAll('.side')
    .forEach(
      (a, i) =>
        (a.innerHTML = (i ? [4, 0, 5, 2] : [3, 1, 6, 7])
          .map(
            (k) =>
              '<button data-slot="' +
              k +
              '" aria-label="' +
              slots[k] +
              '" onclick="roleSlot(' +
              k +
              ')">' +
              item(s.gear[k], slots[k] + (k == 0 ? ' +' + s.forge : '')) +
              '</button>',
          )
          .join('')),
    )
  let w = s.gear[0]
  $('#equippedName').textContent = eq[w][0] + ' +' + s.forge + '　外观 ›'
  $('#equippedName').style.color = colors[rank[w]]
  refreshUpgrades()
  props(sub)
  $('#actions button').innerHTML = icon('switch') + '职业切换'
  $('#points').className = points() ? 'gold' : 'frame'
  $('#points').innerHTML = icon('plus') + (points() ? '天赋加点 · ' + points() : '调整天赋')
  hero()
}
function showRole(title, body) {
  openSheet(title.replaceAll('◆', '').trim(), body)
}
function info(j) {
  statInfo(j)
}
function refreshUpgrades() {
  const better = new Set(),
    base = rating()
  for (const j of s.bag) if (assess(j, base).recommended) better.add(eq[j][1])
  for (const button of document.querySelectorAll('.side button')) {
    const k = Number(button.dataset.slot)
    button.classList.toggle('upgradeable', better.has(k))
    button.title = eq[s.gear[k]][0] + (better.has(k) ? ' · 有更强装备' : '')
  }
  const hint = $('#upgradeHint')
  hint.hidden = !better.size
  hint.textContent = better.size + ' 个部位可提升 ›'
}
function roleSlot(k) {
  const active = s.gear[k],
    base = rating()
  const choices = s.bag
    .filter((j) => eq[j][1] === k && j !== active)
    .map((id) => ({ id, ...assess(id, base) }))
    .sort((a, b) => b.priority - a.priority || rank[b.id] - rank[a.id])
  function row({ id, delta, warning, benefit, recommended }) {
    const [name, , v] = eq[id],
      q = rank[id],
      current = id === active
    return `<div class="row gearRow ${current ? 'currentGear' : ''}">
  ${item(id)}
  <div class="grow"><strong style="color:${colors[q]}">${name}</strong><small>${grades[q]} · ${affix[k]} +${v}${unitFor(k)}</small><small>${warning || benefit || modText(id)}</small></div>
  ${
    current
      ? '<small class="equippedTag">✓ 穿戴中</small>'
      : `<div class="choice"><button class="${id === choices[0]?.id && recommended && (k !== 0 || s.gold < cost()) ? 'gold' : 'frame'}" onclick="${warning ? 'gearCompare(' + id + ',true)' : 'equip(' + k + ',' + id + ')'}">${warning ? '查看风险' : '穿戴'}</button>${warning ? '' : `<button class="seeDiff ${tone(delta)}" onclick="gearCompare(${id},true)">对比 ${signed(delta)} ›</button>`}</div>`
  }
  </div>`
  }
  const forge =
    k === 0
      ? `<div class="forgeBox">
 <div><b>武器栏 +${s.forge} → +${s.forge + 1}</b><small>攻击 ${atk()} → ${atk() + 24}</small></div>
 <button class="gold" onclick="forgeRole()"${s.gold < cost() ? ' disabled' : ''}>${s.gold < cost() ? forgeShortfall() : '强化 · ' + comma(cost()) + ' 金币'}</button>
 <div class="forgeFoot"><small>${forgeHint()}</small><small>持有 ${comma(s.gold)} 金币</small></div></div>`
      : ''
  showRole(
    slots[k] + ' · ' + affix[k],
    forge +
      row({ id: active }) +
      (choices.length
        ? `<div class="gearCount">背包装备 · ${choices.length} 件 <small>优先显示推荐装备</small></div><div class="gearList">${choices.map(row).join('')}</div>`
        : '<p>背包中暂无可替换的' + slots[k] + '。</p>'),
  )
}
function forgeNotice() {
  return forgeMessage(s.forge).unlock
}
function forgeHint() {
  return forgeMessage(s.forge).next
}
function change(fn, action) {
  let oldForge = s.forge,
    old = power(),
    m = max()
  fn()
  resetInactiveBuild()
  s.hp = Math.min(max(), Math.max(encounter.dead ? 0 : 1, Math.round((s.hp / m) * max())))
  save()
  panel(runtime.page)
  let d = power() - old
  const diff = d === 0 ? '战力不变' : (d > 0 ? '↑ 战力 +' : '↓ 战力 ') + comma(d)
  const label = action || '已切换至' + modes[s.mode]
  toast(
    label + (s.forge > oldForge ? forgeNotice() : '') + ' · ' + diff,
    d > 0 ? 'gain' : 'success',
    d,
  )
  if (runtime.page === 1) $('#cells .selected')?.classList.add('applied')
}
function forgeRole() {
  if (s.gold < cost()) return toast(forgeShortfall(), 'error')
  change(() => {
    s.gold -= cost()
    s.forge++
  }, '强化成功')
  roleSlot(0)
}

function talents() {
  showRole(
    '天赋 · 剩余 ' + points() + ' 点',
    ['力量', '坚韧', '精准']
      .map(
        (n, i) =>
          '<div class=row><div class=grow>' +
          n +
          '　' +
          s.talent[i] +
          '/30<br><small>' +
          ['每点攻击 +8', '每点生命 +80', '每点暴击率 +1%'][i] +
          '</small></div><button class="frame subtle" ' +
          (!s.talent[i] ? 'disabled' : '') +
          ' onclick="point(' +
          i +
          ',-1)">－</button><button class="frame addPoint" ' +
          (!points() || s.talent[i] >= 30 ? 'disabled' : '') +
          ' onclick="point(' +
          i +
          ',1)">＋</button></div>',
      )
      .join('') + '<p>从 26 级起每级获得 1 点，可免费重新分配。</p>',
  )
}
function point(i, d) {
  if (d > 0 && (!points() || s.talent[i] >= 30)) return toast('点数不足或已满级', 'error')
  if (d < 0 && !s.talent[i]) return
  change(() => (s.talent[i] += d), ['力量', '坚韧', '精准'][i] + (d > 0 ? ' +1' : ' -1'))
  talents()
}
export {
  forgeHint,
  item,
  showRole,
  forgeNotice,
  rc,
  power,
  change,
  armor,
  speedRate,
  sub,
  points,
  details,
  nav,
  refreshUpgrades,
  viewRole,
  talents,
  props,
  info,
  roleSlot,
  forgeRole,
  point,
}
