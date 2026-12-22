import { heal } from '../combat/effects.js'
import { oreCost } from '../core/balance.js'
import { D } from '../ui/dom.js'
import { baseId } from './state.js'
import { assess } from './rating.js'
import { difference, traits, setOf, isPrime, modText } from './items.js'
import { colors, rank, eq } from './catalog.js'
import { safeItem, valueOfOre } from './state.js'
import { paintBag, visibleItems, enterBag } from './bag.js'
import { save } from '../core/persistence.js'
import { change, showRole } from '../character/panel.js'
import { max } from '../character/stats.js'
import { s } from '../core/save.js'
import { toast } from '../ui/feedback.js'
import { encounter, runtime, bagState } from '../core/session.js'
function useGood(i) {
  if (encounter.dead) return toast('请等待角色恢复', 'error')
  if (i === 0 && s.stock[i] < oreCost(s.forge))
    return toast('还差 ' + (oreCost(s.forge) - s.stock[i]) + ' 铁矿石', 'error')
  if (i === 1 && s.hp >= max()) return toast('生命已满', 'error')
  if (i % 3 === 2) {
    change(
      () => {
        let old = s.socket
        if (old >= 0) s.stock[old]++
        s.socket = old === i ? -1 : i
        if (s.socket >= 0) s.stock[i]--
      },
      s.socket === i ? '宝石已取下' : '镶嵌成功',
    )
    return
  }
  if (!s.stock[i]) return
  if (i === 0) {
    change(() => {
      s.stock[0] -= oreCost(s.forge)
      s.forge++
    }, '强化成功')
    return
  }
  s.stock[i]--
  if (i === 1) heal(600)
  if (i === 3) s.gold += 250
  if (i === 4) runtime.cool.fill(0)
  save()
  paintBag()
  toast(['', '生命已恢复', '', '金币 +250', '技能已就绪'][i], i === 3 ? 'gain' : 'success')
}
function startBatch() {
  bagState.batch = true
  bagState.category = 1
  bagState.marked.clear()
  paintBag()
}
function lowGear(j) {
  return !s.copies[j]?.set && rank[j] < 3 && difference(j) <= 0
}
// Compare the entire bag. On equal rolls prefer worn/locked, then oldest.
function redundant(j) {
  if (!setOf(j) || isPrime(j) || assess(j).recommended) return false
  const values = traits(j)
  return s.bag.some((k, n) => {
    if (k === j || baseId(j) !== baseId(k) || setOf(j) !== setOf(k)) return false
    const other = traits(k)
    if (!values.every(([i, v]) => other.some(([t, w]) => t === i && w >= v))) return false
    return (
      !safeItem(k) ||
      other.length > values.length ||
      other.some(([t, w]) => values.some(([i, v]) => t === i && w > v)) ||
      n < s.bag.indexOf(j)
    )
  })
}
function bulkSelect(all = false) {
  let ids = visibleItems().filter(safeItem)
  bagState.marked = new Set(
    all === null ? [] : all === 2 ? ids.filter(redundant) : all ? ids : ids.filter(lowGear),
  )
  if (all === 2)
    toast(
      bagState.marked.size
        ? '已选较弱重复装 · ' + bagState.marked.size + ' 件'
        : '没有可安全清理的重复装',
      'info',
    )
  if (all === false && !bagState.marked.size) toast('没有符合条件的低阶装备', 'info')
  paintBag()
}
function confirmSalvage() {
  bagState.review = [...bagState.marked].filter(safeItem)
  if (!bagState.review.length) return toast('请先选择装备', 'error')
  let n = bagState.review.reduce((v, k) => v + valueOfOre(k), 0)
  showRole(
    '确认分解 ' + bagState.review.length + ' 件',
    '<div style="max-height:24cqh;overflow:auto">' +
      bagState.review
        .map(
          (j) =>
            '<div class=row style="color:' +
            colors[rank[j]] +
            '">' +
            eq[j][0] +
            '<small>' +
            modText(j) +
            '</small></div>',
        )
        .join('') +
      '</div>' +
      (bagState.review.some((j) => !lowGear(j))
        ? '<p class=down>含套装、高品质或提升装备，请核对。</p>'
        : '') +
      '<p>获得 ' +
      n +
      ' 铁矿石。分解后无法恢复。</p><div class=pflex><button class=frame onclick="D.close()">取消</button><button class="frame danger" onclick="salvage()">确认分解</button></div>',
  )
}
function salvage() {
  if (!bagState.batch || !bagState.review.length || !bagState.review.every(safeItem)) return
  let ore = bagState.review.reduce((v, j) => v + valueOfOre(j), 0)
  for (let j of bagState.review) {
    delete s.mods[j]
    delete s.copies[j]
  }
  s.bag = s.bag.filter((j) => !bagState.review.includes(j))
  s.unread = s.unread.filter((j) => !bagState.review.includes(j))
  s.stock[0] += ore
  bagState.review = []
  save()
  enterBag()
  toast('分解完成 · 铁矿石 +' + ore, 'gain')
}
function pickupPanel() {
  showRole(
    '新掉落自动分解',
    '<p>仅对之后掉落的装备生效，按品质换成铁矿石。当前为' +
      ['关闭', '仅普通', '普通及精良'][s.pickup + 1] +
      '。</p>' +
      ['关闭', '仅普通', '普通及精良']
        .map(
          (n, i) =>
            '<button class=frame aria-pressed="' +
            (s.pickup === i - 1) +
            '" onclick="s.pickup=' +
            (i - 1) +
            ";save();D.close();toast('拾取设置已保存','success')\">" +
            n +
            '</button>',
        )
        .join(' ') +
      '<p>背包满时，首领专属装备在世界地图补领，其他装备折算为 120 金币。</p>',
  )
}
function expandPack() {
  showRole(
    '背包扩容',
    '<p>当前容量 ' +
      s.capacity +
      ' 格　持有 ' +
      s.gems +
      ' 晶石</p><button id=confirmExpansion class=gold onclick="expandNow()" ' +
      (s.gems < 5
        ? 'disabled>还差 ' + (5 - s.gems) + ' 晶石 · 公会领取'
        : '>花费 5 晶石增加 10 格') +
      '</button>',
  )
}
function expandNow() {
  if (!D.open || !D.querySelector('#confirmExpansion')) return
  if (s.gems < 5) return toast('晶石不足', 'error')
  s.gems -= 5
  s.capacity += 10
  save()
  D.close()
  paintBag()
  toast('扩容成功 · 容量 +10', 'gain')
}

export {
  expandPack,
  bulkSelect,
  confirmSalvage,
  pickupPanel,
  startBatch,
  useGood,
  salvage,
  expandNow,
}
