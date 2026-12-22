import { oreCost } from '../core/balance.js'
import { goods } from '../equipment/state.js'
import { cost } from '../equipment/upgrade.js'
import { atk } from '../character/stats.js'
import { eq } from '../equipment/catalog.js'
import { forgeHint, item, showRole } from '../character/panel.js'
import { skillPic } from '../skills/model.js'
import { daily } from '../core/rewards.js'
import { result } from '../combat/encounter.js'
import { loadWalkers, drawTown } from './scene.js'
import { supply } from '../equipment/items.js'
import { s } from '../core/save.js'
import { coin, gem } from '../ui/navigation.js'
import { $, D } from '../ui/dom.js'
import { campState, runtime } from '../core/session.js'
import {
  localDay,
  accrue,
  home,
  mineRate,
  mineCap,
  villageTime,
  targets,
  towerFee,
  mineFee,
  shopIDs,
  lots,
  prices,
  buddies,
  perks,
  jobs,
  landmarks,
} from './model.js'
function refreshTown() {
  localDay()
  accrue()
  let second = Math.floor(Date.now() / 1000)
  if (second === campState.lastTown) return
  campState.lastTown = second
  let n = Math.floor(home.ore),
    r = mineRate(),
    seconds = Math.ceil(((1 - (home.ore % 1)) * 3600) / r),
    next =
      home.ore >= mineCap()
        ? '已满'
        : Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
  let night = villageTime() > 0.26 && villageTime() < 0.74
  $('#tClock').textContent = night ? '月夜' : '暮色'
  $('#tWallet').innerHTML =
    '<div>' +
    coin +
    ' ' +
    (s.gold >= 100000 ? Math.floor(s.gold / 10000) + '万' : s.gold.toLocaleString()) +
    '</div><div>' +
    gem +
    ' ' +
    s.gems +
    '</div>'
  $('#tStock').innerHTML = supply(0) + ' 铁矿石 ' + s.stock[0]
  $('#tReady').innerHTML = '待收 ' + n + ' / ' + mineCap() + '<small>每小时 +' + r + '</small>'
  $('#tCollect').textContent = n ? '收取矿石' : '矿洞 ' + next
  let stars = [home.tower, home.mine - 1, s.forge, 0, s.camp, home.party.length, 0]
  let badges = [
    '',
    n ? '+' + n : '',
    '',
    '',
    '',
    '',
    home.jobs.some((x, j) => x >= targets[j] && !home.paid[j]) ? '!' : '',
  ]
  badges.forEach((v, j) => {
    let el = $('#place' + j)
    el.dataset.ready = !!v
    el.querySelector('.star').textContent = '★'.repeat(Math.min(5, stars[j]))
    el.querySelector('b').textContent = v
    el.querySelector('b').hidden = !v
  })
  if (D.open && campState.building === 1 && $('#minetick')) {
    $('#minetick').textContent = n + ' / ' + mineCap() + '　下次产出 ' + next
    $('#tFill').style.width = (home.ore / mineCap()) * 100 + '%'
  }
  if (D.open && campState.building === 6 && $('#q0'))
    for (let j = 0; j < 3; j++) {
      $('#q' + j).textContent = home.jobs[j] + ' / ' + targets[j]
      let btn = $('#claim' + j)
      btn.disabled = home.paid[j] || home.jobs[j] < targets[j]
      btn.textContent = home.paid[j] ? '已领取' : btn.disabled ? '进行中' : '领取'
    }
  if (D.open && campState.building === 4 && $('#bankNow'))
    $('#bankNow').textContent = '宝箱 · 金币 ' + s.bank + '　经验 ' + s.ex
}
function enterTown() {
  D.close()
  campState.building = -1
  campState.lastTown = -1
  refreshTown()
  loadWalkers()
  drawTown()
}
function townRow(label, sub, button, action, disabled = false, art = '', id = '') {
  return (
    '<div class=trow>' +
    art +
    '<div>' +
    label +
    '<small>' +
    sub +
    '</small></div><button ' +
    (id ? 'id=' + id : '') +
    ' class="' +
    (disabled ? 'frame' : 'gold') +
    '" ' +
    (disabled ? 'disabled ' : '') +
    ' onclick="' +
    action +
    '">' +
    button +
    '</button></div>'
  )
}
function visit(j) {
  if (runtime.page !== 4 || result) return
  campState.building = j
  daily()
  localDay()
  accrue()
  let body = '',
    row = townRow
  if (j === 0)
    body =
      '<p>塔中研习可降低所有主动与被动技能的升级费用。最高 5 级。</p>' +
      row(
        '奥术研究 · Lv.' + home.tower,
        '费用减免 ' +
          home.tower * 5 +
          '%' +
          (home.tower < 5 ? ' → ' + (home.tower + 1) * 5 + '%' : ''),
        home.tower === 5 ? '已满级' : coin + ' ' + towerFee(),
        'townAct(0)',
        home.tower === 5,
        skillPic(14),
      ) +
      row('技能配置', '调整技能、进化与自动释放', '前往', 'panel(3)')
  if (j === 1)
    body =
      '<p>矿洞 Lv.' +
      home.mine +
      '　每小时产出 ' +
      mineRate() +
      ' 铁矿石<br>在线与离线均按实际时间生产，最多储存 12 小时。</p><div class=tprog><div id=tFill></div></div><p id=minetick></p>' +
      row('矿车', '背包已有 ' + s.stock[0] + ' 铁矿石', '收取', 'collectMine()', false, supply(0)) +
      row(
        '加固矿道',
        home.mine >= 6
          ? '产量已达上限'
          : '每小时 ' + mineRate() + ' → ' + (mineRate() + 3) + '，容量 +36',
        home.mine >= 6 ? '已满级' : coin + ' ' + mineFee(),
        'townAct(1)',
        home.mine >= 6,
      )
  if (j === 2)
    body =
      '<p>换剑保留等级，每级攻击 +24。' +
      forgeHint() +
      '。</p>' +
      row(
        eq[s.gear[0]][0] + ' +' + s.forge,
        '攻击 ' + atk() + ' → ' + (atk() + 24),
        coin + ' ' + cost(),
        'townAct(2)',
        false,
        item(s.gear[0]),
      ) +
      row(
        '矿石锻造',
        '消耗 ' + oreCost(s.forge) + ' 铁矿石 · 持有 ' + s.stock[0],
        '强化',
        'townAct(3)',
        false,
        supply(8),
      ) +
      row('分解旧装备', '回收铁矿石', '前往', 'panel(1);startBatch()')
  if (j === 3)
    body =
      '<p>每种货物每天限购 3 次，按本地日期补货。</p>' +
      shopIDs
        .map((id, k) =>
          row(
            goods[id] + ' × ' + lots[k],
            '持有 ' + s.stock[id] + ' · 今日余 ' + (3 - home.sales[k]),
            home.sales[k] >= 3 ? '售罄' : coin + ' ' + prices[k],
            'buyTown(' + k + ')',
            home.sales[k] >= 3,
            supply(id),
          ),
        )
        .join('')
  if (j === 4)
    body =
      '<p id=bankNow></p>' +
      row(
        '营火 +' + s.camp,
        '挂机加成 +' + s.camp * 10 + '% → +' + (s.camp + 1) * 10 + '%',
        gem + ' 10',
        'townAct(4)',
      ) +
      row('快速挂机', '获得 2 小时收益 · 今日剩 ' + s.fast + ' 次', '挂机', 'quick()', !s.fast) +
      row('远征宝箱', '领取金币和经验后返回战场', '领取', 'claim()')
  if (j === 5)
    body =
      '<p>招募后永久加入队伍，只能派出一位伙伴助战。切换免费。</p>' +
      buddies
        .map((name, k) =>
          row(
            name,
            perks[k],
            home.buddy === k ? '助战中' : home.party.includes(k) ? '出战' : '招募 ' + coin + ' 650',
            'hire(' + k + ')',
            home.buddy === k,
            campState.portraits[k] ? '<img class=tface src="' + campState.portraits[k] + '">' : '',
          ),
        )
        .join('')
  if (j === 6)
    body =
      '<p>在线战斗自动累计进度。委托与未领取奖励在本地午夜重置。</p>' +
      jobs
        .map((title, k) =>
          row(
            title + '　<span id=q' + k + '></span>',
            ['金币 +350', '晶石 +3', '晶石 +5'][k],
            '领取',
            'guildClaim(' + k + ')',
            false,
            '',
            'claim' + k,
          ),
        )
        .join('')
  showRole('◆ ' + landmarks[j] + ' ◆', body)
  campState.lastTown = -1
  refreshTown()
}
export { visit, refreshTown, enterTown }
