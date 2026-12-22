import { save } from '../core/persistence.js'
import { gearCompare } from '../ui/sheets.js'
import { toast } from '../ui/feedback.js'
import { item, showRole } from '../character/panel.js'
import { compact } from '../ui/format.js'
import { coin } from '../ui/navigation.js'
import { worn, cats, pendingOrder, goods, locked, safeItem, valueOfOre, unitFor } from './state.js'
import { difference, slotsUsed, supply, modText } from './items.js'
import { rank, grades, eq, colors, slots, affix } from './catalog.js'
import { s } from '../core/save.js'
import { D, $ } from '../ui/dom.js'
import { runtime, bagState, dialogs } from '../core/session.js'
function repaint() {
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
function visibleItems() {
  let ids =
    bagState.category < 2
      ? s.bag.filter((j) => bagState.quality < 0 || rank[j] === bagState.quality)
      : []
  if (bagState.order === 1) ids.sort((a, b) => rank[b] - rank[a])
  if (bagState.order === 2) ids.reverse()
  if (bagState.order === 3) ids.sort((a, b) => difference(b) - difference(a))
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
  bagState.selected = null
  bagState.marked.clear()
  $('#cells').scrollTop = 0
  paintBag()
}
function paintBag() {
  let keep = $('#cells').scrollTop,
    ids = visibleItems()
  if (!ids.includes(bagState.selected))
    bagState.selected = ids.find((j) => j >= 0 && !worn(j)) ?? ids[0] ?? null
  $('#cap').innerHTML = slotsUsed() + ' / ' + s.capacity + '　⊞'
  $('#cats').innerHTML = cats
    .map(
      (n, i) =>
        '<button ' +
        (bagState.batch && i > 1 ? 'disabled' : '') +
        ' class="' +
        (bagState.category === i ? 'chosen' : '') +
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
    (grades[bagState.quality] || '全部') +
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
            (worn(j) ? '<b>已穿戴</b>' : difference(j) > 0 ? '<b>↑</b>' : '') +
            (s.unread.includes(j) ? '<em>新</em>' : '') +
            (locked(j) ? '<div class=lock>' + supply(7) + '</div>' : '')
        return (
          '<button data-j="' +
          j +
          '" aria-label="' +
          n +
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
      : '<div class=emptymsg>暂无符合条件的物品</div>')
  $('#cells').scrollTop = keep
  $('#commands').innerHTML = bagState.batch
    ? '<button class=frame onclick="enterBag()">取消</button><button class=frame onclick="bulkSelect()">全选 / 清空</button><button class=gold onclick="confirmSalvage()">分解 ' +
      bagState.marked.size +
      ' 件</button>'
    : '<button class=frame onclick="pickupPanel()">拾取设置</button><button class=frame onclick="expandPack()">扩容</button><button class=gold onclick="startBatch()">批量分解</button>'
  inspectItem()
}
function chooseItem(j) {
  if (bagState.batch) {
    if (!safeItem(j)) return toast('已穿戴或已锁定，无法分解')
    if (bagState.marked.has(j)) bagState.marked.delete(j)
    else bagState.marked.add(j)
  } else {
    bagState.selected = j
    s.unread = s.unread.filter((n) => n !== j)
  }
  paintBag()
}
function sortBag() {
  bagState.order = (bagState.order + 1) % 4
  $('#cells').scrollTop = 0
  paintBag()
}
function filterBag() {
  showRole(
    '装备品质',
    [-1, 0, 1, 2, 3, 4]
      .map(
        (q) =>
          '<button class=frame style="margin:1cqw;color:' +
          (colors[q] || 'white') +
          '" onclick="filterSet(' +
          q +
          ')">' +
          (grades[q] || '全部') +
          '</button>',
      )
      .join('') + '<p>按品质筛选装备会清空当前分解选择。</p>',
  )
}
function filterSet(q) {
  D.close()
  bagState.category = q < 0 ? 0 : 1
  bagState.quality = q
  bagState.marked.clear()
  $('#cells').scrollTop = 0
  paintBag()
}
function inspectItem() {
  let area = $('#inspect'),
    j = bagState.selected
  if (bagState.batch) {
    area.innerHTML =
      '<strong>已选 ' +
      bagState.marked.size +
      ' 件 · 铁矿石 +' +
      [...bagState.marked].reduce((v, k) => v + valueOfOre(k), 0) +
      '</strong><small>已穿戴、已锁定的装备受到保护。</small><small>全选只包含当前筛选结果中的可分解装备。</small>'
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
        '消耗 8 铁矿石，强化武器栏一级。',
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
    d = difference(j)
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
    (d < 0 ? '#ffa18c' : '#8fffc8') +
    '">' +
    (worn(j) ? '穿戴中' : '战力 ' + (d >= 0 ? '+' : '') + d) +
    '</span></div><div class=line>' +
    affix[k] +
    ' +' +
    v +
    unitFor(k) +
    '　' +
    modText(j) +
    '</div><div class=flex><button class=frame onclick="compareItem()">详情对比</button><button class=frame onclick="lockItem()">' +
    (locked(j) ? '解锁' : '锁定') +
    '</button><button class=gold onclick="' +
    (worn(j) ? 'panel(0)' : 'equip(' + k + ',' + j + ')') +
    '">' +
    (worn(j) ? '查看角色' : '穿戴') +
    '</button></div>'
}
function compareItem() {
  gearCompare()
}
function lockItem() {
  let j = bagState.selected
  if (locked(j)) s.locks = s.locks.filter((v) => v !== j)
  else s.locks.push(j)
  save()
  paintBag()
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
