import { plan } from '../skills/model.js'
import { battleReport, failureAdvice } from './report.js'
import { payout, forgeCost, oreCost } from '../core/balance.js'
import { afterClaim, idleReward, requiredXp } from '../core/yield.js'
import { region, headshots, lords, code } from '../world/model.js'
import { result } from '../combat/encounter.js'
import { details, nav } from '../character/panel.js'
import { comma, timeText, compact } from './format.js'
import { $, D } from './dom.js'
import { s } from '../core/save.js'
import { chest, coin } from './navigation.js'
import { openSheet } from './dialog.js'
import { runtime } from '../core/session.js'
import { daily } from '../core/rewards.js'
function treasure() {
  daily()
  runtime.page = 7
  const quickLoot = idleReward(7200, s.stage, s.camp)
  openSheet(
    '远征宝箱',
    '<div class="vault"><div class="vaultTop">' +
      chest +
      '<div id="live"></div></div>' +
      '<div id="xpPreview"></div></div><p id="killNote"></p><div class="note" id="latestDrops"></div>' +
      '<div class="vaultActions"><button class="frame" onclick="quick()" ' +
      (s.fast ? '' : 'disabled') +
      '>快速挂机 · 2小时<small>今日剩余 ' +
      s.fast +
      ' 次</small></button>' +
      '<button class="gold" id="collectAll" onclick="claim()">领取全部</button></div>' +
      '<small class="quickNote">' +
      (s.fast
        ? '每次快速挂机　金币 +' + comma(quickLoot.gold) + '　经验 +' + comma(quickLoot.xp)
        : '今日快速挂机已用完，明日恢复') +
      '</small>',
  )
  updateChest()
}
function updateChest() {
  const root = $('#live')
  if (!root) return
  const key = [s.bank, s.ex, s.lv, s.xp, s.kills, s.drops.join('/')].join(':')
  if (root.dataset.key === key) return
  root.dataset.key = key
  let next = afterClaim(s)
  root.innerHTML =
    '<div>金币 <strong>+' +
    comma(s.bank) +
    '</strong></div><div>经验 <strong>+' +
    comma(s.ex) +
    '</strong></div>'
  const gain = next.lv - s.lv
  const total = requiredXp(s.lv)
  $('#xpPreview').innerHTML =
    '<div><b>Lv.' +
    s.lv +
    '</b><span>' +
    (gain ? '领取后升至 Lv.' + next.lv : '距升级还差 ' + comma(next.need - next.xp) + ' 经验') +
    '</span></div><div class="pendingBar"><b style="width:' +
    Math.min(100, (100 * (s.xp + s.ex)) / total) +
    '%"></b><i style="width:' +
    (100 * s.xp) / total +
    '%"></i></div>'
  $('#killNote').textContent = '在线击败 ' + comma(s.kills) + ' 只　·　离线收益上限 12 小时'
  $('#latestDrops').textContent = s.drops.length
    ? '已入包　' + s.drops.slice(0, 3).join('、') + (s.drops.length > 3 ? ' 等' : '')
    : '装备掉落后会自动放入背包。'
  $('#collectAll').disabled = !s.bank && !s.ex
  $('#collectAll').textContent = gain ? '领取并升级' : '领取全部'
}
function incomeHtml() {
  const ready = s.xp + s.ex >= requiredXp(s.lv)
  return (
    '<div>挂机收益 <small>' +
    timeText(s.time) +
    '</small></div><div class=payout><span>' +
    coin +
    ' <strong>+' +
    compact(s.bank) +
    '</strong></span><span><b>EXP</b> +' +
    compact(s.ex) +
    '</span></div>' +
    (ready ? '<em class="claimLevel">领取可升 ' + (afterClaim(s).lv - s.lv) + ' 级</em>' : '')
  )
}
function statInfo(j) {
  const [name, value, txt] = details()[j],
    rows = txt.split(' · ')
  openSheet(
    name + '　' + value,
    rows.length > 1
      ? rows
          .map((r) => {
            let m = r.match(/^(.*?)([+]?\d+(?:\.\d+)?%?(?: 秒)?)$/)
            return m
              ? '<div class=row>' + m[1] + '<strong>' + m[2] + '</strong></div>'
              : '<p>' + r + '</p>'
          })
          .join('')
      : '<p>' + txt + '</p>',
  )
}
function resultPanel() {
  nav(2)
  runtime.page = 8
  let r = result,
    z = region(r.stage),
    reward = payout(r.stage, true),
    fail = r.win ? '' : failureAdvice(r, plan(), s.auto, z)
  const extra =
    afterClaim(s).lv > s.lv
      ? '可领宝箱升至 Lv.' + afterClaim(s).lv
      : s.gold >= forgeCost(s.forge) || s.stock[0] >= oreCost(s.forge)
        ? '营地可强化武器 · 攻击 +24'
        : s.gold + s.bank >= forgeCost(s.forge)
          ? '领取宝箱后可强化武器'
          : ''
  const title = r.win ? '讨伐成功' : '挑战失败'
  D.setAttribute('aria-label', title)
  D.innerHTML = `<div class="bossReport">
  <div class="reportHead"><img class="crest" alt="" src="${headshots[z]}"><div><h3 class="${r.win ? '' : 'loss'}">${title}</h3>${lords[z]}　${code(r.stage)}</div></div>
  <div class="reportBody">
  ${fail}
  ${battleReport(r)}
  ${
    r.win
      ? `<div class="reportLoot"><strong>${r.loot}</strong><br>${r.first ? '首通晶石 +' + r.gems + ' 已到账' : '重复讨伐 · 首通晶石已领取'} · ${r.notice}<br>金币 +${comma(reward.gold)}、经验 +${comma(reward.xp)} 已存入宝箱</div>`
      : `<div class="reportNext">${extra}</div>`
  }
  </div>
  <div id="restNote">结算期间按离线效率累计收益</div>
  <div class="reportButtons"><button class="${r.win ? 'gold' : 'frame'}" onclick="continueFight(false)">${r.win ? '继续冒险' : '返回战场'}</button>
    ${r.win ? '' : '<button class="gold" onclick="continueFight(false);panel(3)">调整技能</button>'}
    <button class=frame onclick="continueFight(true)">${r.win ? '再战本关' : '再次挑战'}</button></div>
  </div>`
  D.showModal()
  D.scrollTop = 0
  D.querySelector('.reportButtons .gold').focus({ preventScroll: true })
  $('#toast').textContent = ''
}
export { statInfo, resultPanel, treasure, updateChest, incomeHtml }
