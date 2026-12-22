import { oreCost } from '../core/balance.js'
import { goods } from '../equipment/state.js'
import { forgeNotice } from '../character/panel.js'
import { s } from '../core/save.js'
import { cost, forgeShortfall } from '../equipment/upgrade.js'
import {
  accrue,
  shopLimit,
  hireFee,
  fireFee,
  towerMax,
  mineMax,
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
import { toast } from '../ui/feedback.js'
import { save } from '../core/persistence.js'
function townDone(msg, kind = 'gain') {
  save()
  campState.lastTown = -1
  if (D.open && campState.building >= 0) visit(campState.building)
  else refreshTown()
  toast(msg, kind)
}
function townAct(i) {
  accrue()
  let pay = [towerFee(), mineFee(), cost(), oreCost(s.forge), fireFee][i]
  if ((i === 0 && home.tower >= towerMax) || (i === 1 && home.mine >= mineMax)) return
  if (i < 3) {
    if (s.gold < pay) return toast(i === 2 ? forgeShortfall() : '金币不足', 'error')
    s.gold -= pay
  }
  if (i === 0) home.tower++
  if (i === 1) home.mine++
  if (i === 2) s.forge++
  if (i === 3) {
    if (s.stock[0] < pay) return toast('还差 ' + (pay - s.stock[0]) + ' 铁矿石', 'error')
    s.stock[0] -= pay
    s.forge++
  }
  if (i === 4) {
    if (!D.open || campState.building !== 4 || !D.querySelector('#confirmFire')) return
    if (s.gems < fireFee) return toast('晶石不足', 'error')
    s.gems -= fireFee
    s.camp++
  }
  townDone(
    [
      '研究完成 · 技能费用 -' + home.tower * 5 + '%',
      '矿洞升级完成 · Lv.' + home.mine,
      '攻击 +24' + forgeNotice(),
      '攻击 +24' + forgeNotice(),
      '篝火 +' + s.camp + ' · 离线收益提升',
    ][i],
  )
}
function collectMine() {
  accrue()
  let n = Math.floor(home.ore)
  if (!n) {
    if (D.open) return toast('矿石还在生产中', 'error')
    return visit(1)
  }
  if (!hasSpace(0)) return toast('背包已满，矿石仍保留在矿车中', 'error')
  home.ore -= n
  s.stock[0] += n
  townDone('铁矿石 +' + n)
}
function buyTown(k) {
  if (
    !D.open ||
    campState.building !== 3 ||
    D.querySelector('#confirmBuy')?.dataset.product !== String(k)
  )
    return
  localDay()
  if (campState.panelDay !== home.day) return visit(3)
  let id = shopIDs[k]
  if (home.sales[k] >= shopLimit) return
  if (!hasSpace(id) || s.gold < prices[k]) return visit(3)
  s.gold -= prices[k]
  s.stock[id] += lots[k]
  home.sales[k]++
  townDone('购买成功 · ' + goods[id] + ' +' + lots[k])
}
function hire(k) {
  if (!home.party.includes(k)) {
    if (s.gold < hireFee) return toast('金币不足', 'error')
    s.gold -= hireFee
    home.party.push(k)
  }
  home.buddy = k
  townDone('伙伴助战 · ' + perks[k], 'success')
}
function guildClaim(k) {
  localDay()
  if (home.paid[k] || home.jobs[k] < targets[k]) return
  home.paid[k] = true
  if (!k) s.gold += 350
  else s.gems += k === 1 ? 3 : 5
  townDone('委托完成 · ' + ['金币 +350', '晶石 +3', '晶石 +5'][k])
}

export { collectMine, townAct, buyTown, hire, guildClaim }
