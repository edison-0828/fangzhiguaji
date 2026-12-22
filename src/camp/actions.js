import { oreCost } from '../core/balance.js'
import { goods } from '../equipment/state.js'
import { forgeNotice } from '../character/panel.js'
import { s } from '../core/save.js'
import { cost, forgeShortfall } from '../equipment/upgrade.js'
import {
  accrue,
  towerFee,
  mineFee,
  home,
  hasSpace,
  localDay,
  shopIDs,
  prices,
  lots,
  perks,
  targets,
} from './model.js'
import { visit, refreshTown } from './view.js'
import { D } from '../ui/dom.js'
import { campState } from '../core/session.js'
import { beep, toast } from '../ui/feedback.js'
import { save } from '../core/persistence.js'
function townDone(msg) {
  save()
  beep(810)
  campState.lastTown = -1
  if (D.open && campState.building >= 0) visit(campState.building)
  else refreshTown()
  toast(msg)
}
function townAct(i) {
  accrue()
  let pay = [towerFee(), mineFee(), cost(), oreCost(s.forge), 10][i]
  if ((i === 0 && home.tower >= 5) || (i === 1 && home.mine >= 6)) return
  if (i < 3) {
    if (s.gold < pay) return toast(i === 2 ? forgeShortfall() : '金币不足')
    s.gold -= pay
  }
  if (i === 0) home.tower++
  if (i === 1) home.mine++
  if (i === 2) s.forge++
  if (i === 3) {
    if (s.stock[0] < pay) return toast('还差 ' + (pay - s.stock[0]) + ' 铁矿石')
    s.stock[0] -= pay
    s.forge++
  }
  if (i === 4) {
    if (s.gems < 10) return toast('晶石不足')
    s.gems -= 10
    s.camp++
  }
  townDone(
    [
      '研究完成 · 费用降低',
      '矿洞升级完成',
      '攻击 +24' + forgeNotice(),
      '攻击 +24' + forgeNotice(),
      '离线收益提升',
    ][i],
  )
}
function collectMine() {
  accrue()
  let n = Math.floor(home.ore)
  if (!n) {
    if (D.open) return toast('矿石还在生产中')
    return visit(1)
  }
  if (!hasSpace(0)) return toast('背包已满，矿石仍保留在矿车中')
  home.ore -= n
  s.stock[0] += n
  townDone('铁矿石 +' + n)
}
function buyTown(k) {
  localDay()
  let id = shopIDs[k]
  if (home.sales[k] >= 3) return
  if (!hasSpace(id)) return toast('请先整理背包')
  if (s.gold < prices[k]) return toast('金币不足')
  s.gold -= prices[k]
  s.stock[id] += lots[k]
  home.sales[k]++
  townDone(goods[id] + ' +' + lots[k])
}
function hire(k) {
  if (!home.party.includes(k)) {
    if (s.gold < 650) return toast('金币不足')
    s.gold -= 650
    home.party.push(k)
  }
  home.buddy = k
  townDone('伙伴助战 · ' + perks[k])
}
function guildClaim(k) {
  localDay()
  if (home.paid[k] || home.jobs[k] < targets[k]) return
  home.paid[k] = true
  if (!k) s.gold += 350
  else s.gems += k === 1 ? 3 : 5
  townDone('委托完成 · 奖励已到账')
}

export { collectMine, townAct, buyTown, hire, guildClaim }
