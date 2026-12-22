import { oreCost } from '../core/balance.js'
import { D } from '../ui/dom.js'
import { difference, modText } from './items.js'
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
  if (encounter.dead) return toast('请等待角色恢复')
  if (i === 0 && s.stock[i] < oreCost(s.forge)) return toast('需要 ' + oreCost(s.forge) + ' 铁矿石')
  if (i === 1 && s.hp >= max()) return toast('生命已满')
  if (i % 3 === 2) {
    change(() => {
      let old = s.socket
      if (old >= 0) s.stock[old]++
      s.socket = old === i ? -1 : i
      if (s.socket >= 0) s.stock[i]--
    })
    return
  }
  if (!s.stock[i]) return
  if (i === 0) {
    change(() => {
      s.stock[0] -= oreCost(s.forge)
      s.forge++
    })
    return
  }
  s.stock[i]--
  if (i === 1) s.hp = Math.min(max(), s.hp + 600)
  if (i === 3) s.gold += 250
  if (i === 4) runtime.cool.fill(0)
  save()
  paintBag()
  toast(['', '生命已恢复', '', '金币 +250', '技能已就绪'][i])
}
function startBatch() {
  bagState.batch = true
  bagState.category = 1
  bagState.marked.clear()
  paintBag()
}
function lowGear(j) {
  return rank[j] < 3 && difference(j) <= 0
}
function bulkSelect(all = false) {
  let ids = visibleItems().filter(safeItem)
  bagState.marked = new Set(all === null ? [] : all ? ids : ids.filter(lowGear))
  if (all === false && !bagState.marked.size) toast('没有符合条件的低阶装备')
  paintBag()
}
function confirmSalvage() {
  bagState.review = [...bagState.marked].filter(safeItem)
  if (!bagState.review.length) return toast('请先选择装备')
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
        ? '<p class=down>所选包含史诗、传说或可提升战力的装备。</p>'
        : '') +
      '<p>获得 ' +
      n +
      ' 铁矿石。分解后无法恢复。</p><div class=pflex><button class=frame onclick="D.close()">取消</button><button class=gold onclick="salvage()">确认分解</button></div>',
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
  toast('铁矿石 +' + ore)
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
            '<button class=frame onclick="s.pickup=' +
            (i - 1) +
            ";save();D.close();toast('设置已保存')\">" +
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
      ' 晶石</p><button class=gold onclick="expandNow()">花费 5 晶石增加 10 格</button>',
  )
}
function expandNow() {
  if (s.gems < 5) return toast('晶石不足')
  s.gems -= 5
  s.capacity += 10
  save()
  D.close()
  paintBag()
  toast('背包容量 +10')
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
