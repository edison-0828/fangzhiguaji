import { payout, forgeCost, oreCost } from '../core/balance.js'
import { afterClaim, idleReward, requiredXp } from '../core/yield.js'
import { region, headshots, lords, code, signs } from '../world/model.js'
import { result } from '../combat/encounter.js'
import { evo, branches, eff } from '../skills/model.js'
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
function skillHint(i, l) {
  let branch = i < 8 ? evo(i) : 0
  let note = branch
    ? '已选 · ' + branches[i][branch - 1]
    : i < 8
      ? l < 3
        ? '3 级可进化'
        : '可选进化分支'
      : '装备后生效'
  if (l === 5) return note + '　·　已满级'
  let label = [
    '伤害',
    '群伤',
    '治疗',
    '伤害',
    '主目标',
    '群伤',
    '伤害',
    '群伤',
    '攻击',
    '灼烧',
    '减伤',
    '冷却缩减',
    '击杀回血',
    '暴击率',
  ][i]
  let factor =
    branch === 1 && i === 1
      ? 1.6
      : branch === 2 && i === 4
        ? 1.5
        : branch === 2 && i === 5
          ? 2
          : branch === 2 && i === 6
            ? 1.6
            : 1
  let amount = +(eff(i, l + 1) * factor).toFixed(1) + (i === 2 && branch === 2 ? 350 : 0)
  return '下一级' + label + ' ' + amount + ([2, 8, 12].includes(i) ? '' : '%') + '　·　' + note
}
function resultPanel() {
  nav(2)
  runtime.page = 8
  let r = result,
    z = region(r.stage),
    reward = payout(r.stage, true),
    fail =
      afterClaim(s).lv > s.lv
        ? '先领宝箱升至 Lv.' + afterClaim(s).lv + '，再来挑战。'
        : s.gold >= forgeCost(s.forge) || s.stock[0] >= oreCost(s.forge)
          ? '营地可强化武器至 +' + (s.forge + 1) + '，攻击 +24。'
          : s.gold + s.bank >= forgeCost(s.forge)
            ? '领取宝箱后可强化武器至 +' + (s.forge + 1) + '。'
            : r.elapsed >= 60
              ? '时间耗尽，试试换用高伤害技能。'
              : '重击前施放森之守护，或换用铁卫。'
  D.innerHTML =
    '<center><h3>✦ ' +
    (r.win ? '讨伐成功' : '挑战失败') +
    ' ✦</h3><img class=crest src="' +
    headshots[z] +
    '"><strong>' +
    lords[z] +
    '　' +
    code(r.stage) +
    '</strong><div class=summaryLine><span>耗时<b>' +
    r.elapsed +
    ' 秒</b></span><span>承受伤害<b>' +
    comma(r.taken) +
    '</b></span><span>首领生命<b>' +
    r.percent +
    '%</b></span></div>' +
    (r.win
      ? '<div class=note><strong>' +
        r.loot +
        '</strong><br>晶石 +5 已到账<br>金币 +' +
        comma(reward.gold) +
        '、经验 +' +
        comma(reward.xp) +
        ' 已存入宝箱</div><p>' +
        r.notice +
        '</p>'
      : '<div class=note>' + signs[z] + '<br>' + fail + '</div>') +
    '<p id="restNote">结算期间按离线效率累计收益</p><button class=gold onclick="continueFight(false)">' +
    (r.win ? '继续冒险' : '返回战场') +
    '</button> ' +
    (r.win ? '' : '<button class=frame onclick="continueFight(true)">再次挑战</button>') +
    '</center>'
  D.showModal()
  $('#toast').textContent = ''
}
export { skillHint, statInfo, resultPanel, treasure, updateChest, incomeHtml }
