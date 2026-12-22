import { crest } from '../ui/insignia.js'
import { builds } from '../skills/builds.js'
import { setInfo } from './traits.js'
import { assess, rating } from './rating.js'
import { setOf, isPrime } from './items.js'
import { panel } from '../ui/pages.js'
import { oreCost } from '../core/balance.js'
import { save } from '../core/persistence.js'
import { gearCompare } from './comparison.js'
import { toast } from '../ui/feedback.js'
import { item, showRole, refreshUpgrades } from '../character/panel.js'
import { compact } from '../ui/format.js'
import { coin } from '../ui/navigation.js'
import { worn, cats, pendingOrder, goods, locked, safeItem, valueOfOre, unitFor } from './state.js'
import { slotsUsed, supply, modText } from './items.js'
import { rank, grades, eq, colors, slots, affix } from './catalog.js'
import { s } from '../core/save.js'
import { D, $ } from '../ui/dom.js'
import { runtime, bagState, dialogs } from '../core/session.js'
import { icon } from '../ui/action-icon.js'
function repaint() {
  if (runtime.page === 0) return refreshUpgrades()
  if (runtime.page !== 1) return
  if (D.open || bagState.batch) {
    dialogs.bagPending = true
    return
  }
  paintBag()
}
function enterBag() {
  dialogs.bagPending = false
  D.close()
  bagState.batch = false
  bagState.marked.clear()
  paintBag()
}
function ratings() {
  const scores = new Map(),
    base = rating()
  return (j) => {
    if (!scores.has(j)) scores.set(j, assess(j, base))
    return scores.get(j)
  }
}
function visibleItems(score = ratings()) {
  let ids =
    bagState.category < 2
      ? s.bag.filter(
          (j) =>
            (!bagState.set || setOf(j) === bagState.set) &&
            (bagState.quality < 0 || rank[j] === bagState.quality) &&
            (bagState.slot < 0 || eq[j][1] === bagState.slot) &&
            (!bagState.upgrades || score(j).recommended),
        )
      : []
  if (bagState.order === 1) ids.sort((a, b) => rank[b] - rank[a])
  if (bagState.order === 2) ids.reverse()
  if (bagState.order === 3) ids.sort((a, b) => score(b).priority - score(a).priority)
  if (!bagState.batch && bagState.quality < 0)
    s.stock.forEach((v, i) => {
      if ((v || s.socket === i) && (!bagState.category || bagState.category === (i % 3) + 2))
        ids.push(-1 - i)
    })
  return ids
}
function categorySet(i) {
  bagState.category = i
  bagState.quality = -1
  bagState.set = 0
  bagState.slot = -1
  bagState.upgrades = false
  bagState.selected = null
  bagState.marked.clear()
  $('#cells').scrollTop = 0
  paintBag()
}
function paintBag() {
  let keep = $('#cells').scrollTop,
    score = ratings(),
    ids = visibleItems(score)
  if (!ids.includes(bagState.selected))
    bagState.selected = ids.find((j) => j >= 0 && !worn(j)) ?? ids[0] ?? null
  $('#cap').innerHTML = slotsUsed() + ' / ' + s.capacity + '　⊞'
  $('#cats').innerHTML = cats
    .map(
      (n, i) =>
        '<button ' +
        (bagState.batch && i > 1 ? 'disabled title=批量分解仅限装备' : '') +
        ' class="' +
        (bagState.category === i ? 'chosen' : '') +
        '" aria-pressed="' +
        (bagState.category === i) +
        '" onclick="categorySet(' +
        i +
        ')">' +
        n +
        '</button>',
    )
    .join('')
  $('#tools').innerHTML =
    '<small>' +
    coin +
    ' ' +
    compact(s.gold) +
    '</small><button onclick="sortBag()">排序 · ' +
    pendingOrder[bagState.order] +
    ' ↕</button><button onclick="filterBag()">筛选 · ' +
    ([
      setInfo(bagState.set)?.set,
      grades[bagState.quality],
      slots[bagState.slot],
      bagState.upgrades ? '提升' : '',
    ]
      .filter(Boolean)
      .join('·') || '全部') +
    ' ▾</button>'
  $('#cells').innerHTML =
    ids
      .map((j) => {
        let a = j < 0,
          i = -j - 1,
          n = a ? goods[i] : eq[j][0]
        let inner = a
          ? '<div class=item style="--q:' +
            colors[[0, 1, 3, 2, 1, 3][i]] +
            '">' +
            supply(i) +
            '</div>' +
            (s.stock[i] ? '<u>×' + compact(s.stock[i]) + '</u>' : '') +
            (s.socket === i ? '<b>已镶嵌</b>' : '')
          : item(j) +
            (setOf(j)
              ? '<span class="setMark" title="' +
                setInfo(setOf(j)).set +
                '套">' +
                (isPrime(j) ? '<i>★</i>' : '') +
                crest(setInfo(setOf(j)).source) +
                '</span>'
              : '') +
            (worn(j)
              ? '<b class="worn">✓ 已穿戴</b>'
              : score(j).recommended
                ? '<b class=better aria-label="推荐提升">↑</b>'
                : score(j).warning
                  ? '<b class="better risk" aria-label="替换有损失">!</b>'
                  : '') +
            (s.unread.includes(j) ? '<em>新</em>' : '') +
            (locked(j) ? '<div class=lock>' + icon('lock') + '</div>' : '')
        return (
          '<button data-grade="' +
          (a ? 'supply' : rank[j]) +
          '" data-j="' +
          j +
          '" aria-pressed="' +
          (bagState.batch ? bagState.marked.has(j) : j === bagState.selected) +
          '" aria-label="' +
          n +
          (a
            ? ''
            : (worn(j) ? ' 已穿戴' : '') +
              (setOf(j) ? ' ' + setInfo(setOf(j)).set + '套' : '') +
              (locked(j) ? ' 已锁定' : '') +
              (isPrime(j) ? ' 极品' : '') +
              (score(j).warning || (score(j).recommended ? ' 推荐提升' : ''))) +
          '" class="cell ' +
          (bagState.batch
            ? bagState.marked.has(j)
              ? 'picked'
              : !safeItem(j)
                ? 'protected'
                : ''
            : j === bagState.selected
              ? 'selected'
              : '') +
          '" onclick="chooseItem(' +
          j +
          ')">' +
          inner +
          '</button>'
        )
      })
      .join('') +
    (ids.length
      ? '<div class=vacant>◆</div>'.repeat(
          Math.max(0, Math.min(20 - ids.length, s.capacity - slotsUsed())),
        )
      : '<div class=emptymsg>暂无符合条件的物品<br><button class=frame onclick="filterSet(-1)">查看全部</button></div>')
  $('#cells').scrollTop = keep
  $('#commands').innerHTML = bagState.batch
    ? '<button class="frame subtle" onclick="enterBag()">取消</button><button class=frame onclick="bulkSelect()">选低阶</button><button class="frame danger" onclick="confirmSalvage()">分解 ' +
      bagState.marked.size +
      ' 件</button>'
    : `<button class="frame subtle" onclick="pickupPanel()">${icon('sliders')}拾取设置</button><button class=frame onclick="expandPack()">${icon('plus')}扩容</button><button class="frame danger" onclick="startBatch()">${icon('break')}批量分解</button>`
  if (bagState.batch) $('#commands .danger').disabled = !bagState.marked.size
  inspectItem()
}
function chooseItem(j) {
  if (bagState.batch) {
    if (!safeItem(j)) return toast(locked(j) ? '已锁定，无法分解' : '已穿戴，无法分解', 'error')
    if (bagState.marked.has(j)) bagState.marked.delete(j)
    else bagState.marked.add(j)
  } else {
    bagState.selected = j
    s.unread = s.unread.filter((n) => n !== j)
    const cell = $('#cells [data-j="' + j + '"]')
    if (cell) {
      const previous = $('#cells .selected')
      previous?.classList.remove('selected')
      previous?.setAttribute('aria-pressed', 'false')
      cell.setAttribute('aria-pressed', 'true')
      cell.classList.add('selected')
      cell.querySelector('em')?.remove()
      inspectItem()
      return
    }
  }
  paintBag()
}
function showUpgrades() {
  Object.assign(bagState, {
    category: 1,
    quality: -1,
    slot: -1,
    set: 0,
    upgrades: true,
    order: 3,
    selected: null,
  })
  panel(1)
  $('#cells').scrollTop = 0
}
function sortBag() {
  showRole(
    '装备排序',
    '<div class="orderOptions">' +
      ['默认顺序', '品质从高到低', '最新获得优先', '推荐提升优先']
        .map(
          (name, i) =>
            `<button class="${bagState.order === i ? 'gold' : 'frame'}" onclick="setOrder(${i})">${name}</button>`,
        )
        .join('') +
      '</div>',
  )
}
function setOrder(order) {
  bagState.order = order
  bagState.selected = null
  D.close()
  $('#cells').scrollTop = 0
  paintBag()
  toast('排序 · ' + pendingOrder[order], 'info')
}
function filterBag() {
  function options(name, list) {
    return (
      '<div class="filterOptions">' +
      ['全部', ...list]
        .map(
          (v, i) =>
            `<label><input type="radio" name="${name}" value="${i - 1}" ${bagState[name] === i - 1 ? 'checked' : ''}><span style="color:${name === 'quality' && i ? colors[i - 1] : 'inherit'}">${v}</span></label>`,
        )
        .join('') +
      '</div>'
    )
  }
  showRole(
    '装备筛选',
    `<form id="gearFilter"><label class="filterSet">套装<select name="gearSet"><option value="0">全部套装</option>${builds.map((b) => `<option value="${b.id}" ${bagState.set === b.id ? 'selected' : ''}>${b.set} · ${b.name}</option>`).join('')}</select></label>品质${options('quality', grades)}部位${options('slot', slots)}
 <label class="onlyBetter"><input type="checkbox" name="upgrades" ${bagState.upgrades ? 'checked' : ''}>只看推荐提升（排除流派损失）</label>
 ${bagState.batch ? '<p>更改筛选会清空已选装备。</p>' : ''}
 <div class="gearActions"><button type="button" class="frame" onclick="filterSet(-1)">清除筛选</button><button type="button" class="gold" onclick="filterSet()">应用筛选</button></div></form>`,
  )
}
function filterSet(q) {
  const data = q == null ? new FormData($('#gearFilter')) : null
  bagState.set = Number(data?.get('gearSet') ?? 0)
  bagState.slot = Number(data?.get('slot') ?? -1)
  bagState.quality = Number(data?.get('quality') ?? q)
  bagState.upgrades = !!data?.has('upgrades')
  bagState.category = bagState.batch || data ? 1 : 0
  bagState.selected = null
  bagState.marked.clear()
  D.close()
  $('#cells').scrollTop = 0
  paintBag()
  toast(data ? '筛选已应用 · ' + visibleItems().length + ' 件' : '筛选已清除', 'info')
}
export { setOrder, showUpgrades }
function inspectItem() {
  let area = $('#inspect'),
    j = bagState.selected
  if (bagState.batch) {
    area.innerHTML =
      '<strong>已选 ' +
      bagState.marked.size +
      ' 件 · 铁矿石 +' +
      [...bagState.marked].reduce((v, k) => v + valueOfOre(k), 0) +
      '</strong><small>同款同套只选较弱副本，跳过极品和推荐装。</small><div class=flex><button class=frame onclick="bulkSelect(2)">选重复</button><button class=frame onclick="bulkSelect(true)">全选可分解</button><button class=frame onclick="bulkSelect(null)">清空</button></div>'
    return
  }
  if (j === null) {
    area.innerHTML = '<center>切换分类或清除筛选查看物品</center>'
    return
  }
  if (j < 0) {
    let i = -1 - j
    area.innerHTML =
      '<strong class=title>' +
      goods[i] +
      (s.socket === i ? ' · 已镶嵌' : ' × ' + s.stock[i]) +
      '</strong><div class=line>' +
      [
        '消耗 ' + oreCost(s.forge) + ' 铁矿石，强化武器栏一级。',
        '立即恢复 600 点生命。',
        '镶入武器栏，攻击 +15。替换时返还。',
        '兑换 250 金币。',
        '立即重置所有技能冷却。',
        '镶入武器栏，生命 +150。替换时返还。',
      ][i] +
      '</div><button class=gold onclick="useGood(' +
      i +
      ')">' +
      (i % 3 === 2
        ? s.socket === i
          ? '取下'
          : '镶嵌'
        : ['强化武器', '使用', '', '兑换', '使用'][i]) +
      '</button>'
    return
  }
  let [n, k, v] = eq[j],
    q = rank[j],
    evaluation = assess(j),
    d = evaluation.delta,
    risk = evaluation.warning
  area.innerHTML =
    '<div class=flex><strong class=title style="color:' +
    colors[q] +
    '">' +
    n +
    '</strong><small>' +
    grades[q] +
    ' · ' +
    slots[k] +
    '</small><span style="color:' +
    (risk || d < 0 ? '#ffa18c' : '#8fffc8') +
    '">' +
    (worn(j)
      ? '✓ 已穿戴'
      : risk
        ? '！谨慎替换'
        : (d > 0 ? '↑ ' : d < 0 ? '↓ ' : '') + '战力 ' + (d > 0 ? '+' : '') + d) +
    '</span></div><div class=line>' +
    (risk
      ? '<span class="riskNote">' + risk + ' · 战力 ' + (d > 0 ? '+' : '') + d + '</span>'
      : evaluation.benefit || affix[k] + ' +' + v + unitFor(k) + '　' + modText(j)) +
    `</div><div class="flex itemActions"><button class=frame onclick="${risk ? 'gearCompare(' + s.gear[k] + ')' : 'compareItem()'}">${risk ? '当前装备' : icon('compare') + (worn(j) ? '详情' : '对比')}</button>
    <button class="frame lockToggle" aria-pressed="${locked(j)}" aria-label="${locked(j) ? '已锁定，点击解锁' : '锁定'}" onclick="lockItem()">${locked(j) ? '✓ 已锁定' : icon('lock') + '锁定'}</button>
    <button class="${worn(j) ? 'frame' : 'gold'}" onclick="` +
    (worn(j) ? 'panel(0)' : risk ? 'compareItem()' : 'equip(' + k + ',' + j + ')') +
    '">' +
    (worn(j) ? '查看角色' : risk ? '查看风险' : icon('wear') + '穿戴') +
    '</button></div>'
}
function compareItem() {
  gearCompare(bagState.selected)
}
function lockItem() {
  let j = bagState.selected
  if (j === null || j < 0) return
  if (locked(j)) s.locks = s.locks.filter((v) => v !== j)
  else s.locks.push(j)
  save()
  paintBag()
  toast(locked(j) ? '装备已锁定 · 再点解锁' : '装备已解锁', 'success')
}
export {
  repaint,
  paintBag,
  visibleItems,
  enterBag,
  categorySet,
  sortBag,
  filterBag,
  chooseItem,
  filterSet,
  compareItem,
  lockItem,
}
