import { oreCost } from '../core/balance.js'
import { goods } from '../equipment/state.js'
import { cost } from '../equipment/upgrade.js'
import { atk } from '../character/stats.js'
import { eq } from '../equipment/catalog.js'
import { forgeHint, item, showRole } from '../character/panel.js'
import { idleReward } from '../core/yield.js'
import { comma, compact, timeText } from '../ui/format.js'
import { skillPic, upgradePrice } from '../skills/model.js'
import { daily } from '../core/rewards.js'
import { result } from '../combat/encounter.js'
import { loadWalkers, drawTown } from './scene.js'
import { supply } from '../equipment/items.js'
import { s } from '../core/save.js'
import { coin, gem } from '../ui/navigation.js'
import { $, D } from '../ui/dom.js'
import { campState, runtime } from '../core/session.js'
import {
  hasSpace,
  shopLimit,
  hireFee,
  fireFee,
  towerMax,
  mineMax,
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
  const second = Math.floor(Date.now() / 1000)
  if (second === campState.lastTown) return
  campState.lastTown = second
  localDay()
  daily()
  accrue()
  const n = Math.floor(home.ore),
    cap = mineCap(),
    rate = mineRate()
  const until = (amount) => timeText(Math.ceil(((amount - home.ore) * 3600) / rate))
  const full = n >= cap,
    next = full ? '已满仓' : until(n + 1).slice(3)
  const phase = villageTime()
  $('#tClock').textContent = phase > 0.26 && phase < 0.74 ? '月夜' : '暮色'
  $('#tWallet').innerHTML =
    `<div>${coin} ${compact(s.gold)}</div><div>${gem} ${compact(s.gems)}</div>`
  $('#tStock').innerHTML = supply(0) + ' 铁矿石 ' + compact(s.stock[0])
  $('#tReady').innerHTML =
    `待收 ${n} / ${cap}<small>${full ? '矿车已满' : '每小时 +' + rate}</small>`
  $('#tCollect').className = n && hasSpace(0) ? 'gold' : 'frame'
  $('#tCollect').textContent = n ? '收取矿石' : '矿洞 ' + next
  const ready = home.jobs.filter((x, k) => x >= targets[k] && !home.paid[k]).length
  const upgrades = [
    home.tower < towerMax && s.gold >= towerFee(),
    home.mine < mineMax && s.gold >= mineFee(),
    s.gold >= cost() || s.stock[0] >= oreCost(s.forge),
    false,
    s.gems >= fireFee,
  ]
  const levels = [
    'Lv.' + home.tower,
    'Lv.' + home.mine,
    '+' + s.forge,
    '',
    '+' + s.camp,
    home.party.length + '/' + buddies.length,
    '',
  ]
  const rewards = ['', n ? '+' + n : '', '', '', '', '', ready ? '领 ' + ready : '']
  levels.forEach((lv, j) => {
    const el = $('#place' + j),
      badge = el.querySelector('b')
    const msg = rewards[j] || (upgrades[j] ? '↑' : '')
    el.dataset.ready = !!msg
    el.dataset.upgrade = !!upgrades[j]
    el.dataset.reward = !!rewards[j]
    el.querySelector('.star').textContent = lv
    badge.textContent = msg
    badge.hidden = !msg
    el.setAttribute(
      'aria-label',
      [
        landmarks[j],
        lv,
        rewards[j] ? '可领取 ' + (j === 1 ? n : ready) : '',
        upgrades[j] ? '可升级' : '',
      ]
        .join(' ')
        .trim(),
    )
  })
  if (!D.open) return
  const j = campState.building
  if (campState.panelDay !== home.day && [3, 4, 6].includes(j)) return visit(j)
  if ($('#resetClock')) {
    const midnight = new Date()
    midnight.setHours(24, 0, 0, 0)
    $('#resetClock').textContent = timeText(Math.ceil((midnight - Date.now()) / 1000))
  }
  if (j === 1 && $('#minetick')) {
    $('#minetick').textContent = full
      ? '已满仓 · 收取后继续生产'
      : `下一份 ${next}　满仓还需 ${until(cap)}`
    $('#tFill').style.width = (home.ore / cap) * 100 + '%'
    $('#oreCount').textContent = n + ' / ' + cap
    const take = $('#takeOre')
    take.disabled = !n || !hasSpace(0)
    take.textContent = !n ? '生产中' : !hasSpace(0) ? '背包已满' : '收取 ' + n
  }
  if (j === 6 && $('#q0')) {
    for (let k = 0; k < jobs.length; k++) {
      $('#q' + k).textContent = home.jobs[k] + ' / ' + targets[k]
      $('#jobBar' + k).style.width = (home.jobs[k] / targets[k]) * 100 + '%'
      const btn = $('#claim' + k)
      btn.disabled = home.paid[k] || home.jobs[k] < targets[k]
      btn.dataset.active = home.paid[k]
      btn.textContent = home.paid[k] ? '✓ 已领取' : btn.disabled ? '进行中' : '领取'
    }
  }
  if (j === 4 && $('#bankNow')) {
    $('#bankNow').textContent = `金币 ${comma(s.bank)} · 经验 ${comma(s.ex)}`
    const claim = $('#campClaim')
    claim.disabled = !s.bank && !s.ex
  }
  // Collections take priority over spending. Equal choices stay blue.
  const available = D.querySelectorAll('.trow button:enabled[data-priority]')
  const primary = [...available].find((btn) => btn.dataset.priority === 'claim') || available[0]
  for (const btn of available) btn.className = btn === primary ? 'gold' : 'frame'
  for (const btn of D.querySelectorAll('.trow button.gold:disabled')) btn.className = 'frame'
}
function enterTown() {
  D.close()
  campState.building = -1
  campState.lastTown = -1
  refreshTown()
  loadWalkers()
  drawTown()
}

function row(label, sub, button, action, disabled = false, art = '', id = '') {
  const priority = id
    ? 'claim'
    : action.startsWith('townAct(') || action === 'quick()' || action === 'reviewFire()'
      ? 'upgrade'
      : ''
  return `<div class="trow">${art}<div>${label}<small>${sub}</small></div>
    <button ${id ? 'id="' + id + '"' : ''} class="frame ${action.startsWith('panel(') ? 'subtle' : ''}" ${priority ? 'data-priority="' + priority + '"' : ''} ${button === '✓ 助战中' ? 'data-active=true' : ''} ${disabled ? 'disabled' : ''} onclick="${action}">${button}</button></div>`
}
function summary(label, value, note = '') {
  return `<div class="campSummary"><div>${label}</div><strong>${value}</strong>${note ? '<small>' + note + '</small>' : ''}</div>`
}
const compare = (now, after) => `${now} <span class="campGain">→ ${after}</span>`
const shortage = (need, have, unit = '金币', source = '篝火领宝箱') =>
  need > have ? `<span class="campMissing">缺 ${comma(need - have)} ${unit} · ${source}</span>` : ''
const balance = () => `持有 ${coin} ${comma(s.gold)}`
const resetNote = (label) => `<div class="campReset">${label}<span id="resetClock"></span></div>`

function towerPanel() {
  const lv = home.tower,
    maxed = lv >= towerMax
  const discount = (n) => n * 5 + '%'
  const price = (n) => upgradePrice(1, n) + ' 金币'
  return (
    summary(
      `技能升级费用减免 · Lv.${lv} / ${towerMax}`,
      maxed ? discount(lv) : compare(discount(lv), discount(lv + 1)),
      '1 → 2 级费用　' + (maxed ? price(lv) : compare(price(lv), price(lv + 1))),
    ) +
    row(
      '奥术研究',
      maxed ? '全部主动、被动技能已享最高减免' : shortage(towerFee(), s.gold) || balance(),
      maxed ? '已满级' : '研究 ' + coin + ' ' + comma(towerFee()),
      'townAct(0)',
      maxed || s.gold < towerFee(),
      skillPic(14),
    ) +
    row('技能配置', '主动与被动技能均享受折扣', '前往', 'panel(3)')
  )
}
function minePanel() {
  const lv = home.mine,
    maxed = lv >= mineMax
  return (
    summary(
      `矿洞 Lv.${lv} · 每小时 +${mineRate()} 铁矿石`,
      '<span id="oreCount"></span>',
      '<div class="tprog"><div id="tFill"></div></div><span id="minetick"></span>',
    ) +
    row(
      '矿车 · 可存 12 小时产量',
      hasSpace(0) ? '背包已有 ' + s.stock[0] + ' 铁矿石' : '整理背包后再领取，矿石仍保留',
      '收取',
      'collectMine()',
      false,
      supply(0),
      'takeOre',
    ) +
    row(
      '加固矿道',
      maxed
        ? '产量和容量已达上限'
        : `每小时 ${compare(mineRate(), mineRate(lv + 1))}<br>容量 ${compare(mineCap(), mineCap(lv + 1))}` +
            (s.gold < mineFee() ? '<br>' + shortage(mineFee(), s.gold) : ''),
      maxed ? '已满级' : '升级 ' + coin + ' ' + comma(mineFee()),
      'townAct(1)',
      maxed || s.gold < mineFee(),
    )
  )
}
function forgePanel() {
  const ore = oreCost(s.forge),
    gold = cost()
  return (
    summary(
      eq[s.gear[0]][0] + '　' + compare('+' + s.forge, '+' + (s.forge + 1)),
      '攻击 ' + compare(atk(), atk() + 24),
      forgeHint() + ' · 换装保留强化',
    ) +
    row(
      '金币强化',
      shortage(gold, s.gold) || balance(),
      coin + ' ' + comma(gold),
      'townAct(2)',
      s.gold < gold,
      item(s.gear[0]),
    ) +
    row(
      '矿石强化',
      shortage(ore, s.stock[0], '铁矿石', '矿洞收取') || '持有 ' + s.stock[0] + ' 铁矿石',
      ore + ' 铁矿石',
      'townAct(3)',
      s.stock[0] < ore,
      supply(0),
    ) +
    row('分解旧装备', '回收铁矿石，两种强化任选其一', '前往', 'panel(1);startBatch()')
  )
}

function shopPanel() {
  return (
    resetNote('午夜补货 · 每种限购 ' + shopLimit + ' 次') +
    shopIDs
      .map((id, k) => {
        const left = shopLimit - home.sales[k],
          price = prices[k]
        const reason = !left
          ? '明日补货'
          : !hasSpace(id)
            ? '背包已满 · 请先整理'
            : shortage(price, s.gold)
        return row(
          goods[id] + ' × ' + lots[k],
          `持有 ${s.stock[id]} · 今日余 ${left}${reason ? '<br>' + reason : ''}`,
          !left ? '售罄' : '购买 ' + coin + ' ' + price,
          'reviewPurchase(' + k + ')',
          !!reason,
          supply(id),
        )
      })
      .join('')
  )
}
function reviewPurchase(k) {
  if (
    runtime.page !== 4 ||
    !D.open ||
    campState.building !== 3 ||
    result ||
    !Number.isInteger(k) ||
    shopIDs[k] == null
  )
    return
  localDay()
  const id = shopIDs[k],
    price = prices[k],
    left = shopLimit - home.sales[k]
  if (campState.panelDay !== home.day || !hasSpace(id) || s.gold < price || !left) return visit(3)
  showRole(
    '确认购买',
    summary(
      supply(id) + ' ' + goods[id] + ' × ' + lots[k],
      coin + ' ' + price + ' 金币',
      `持有数量 ${compare(s.stock[id], s.stock[id] + lots[k])}　今日余量 ${compare(left, left - 1)}`,
    ) +
      `<p>金币余额　${compare(comma(s.gold), comma(s.gold - price))}</p>
    <div class="campButtons"><button id="cancelBuy" class="frame subtle" onclick="visit(3)">取消</button>
    <button id="confirmBuy" data-product="${k}" class="gold" onclick="buyTown(${k})">确认购买</button></div>`,
  )
}
export function reviewFire() {
  if (runtime.page !== 4 || !D.open || campState.building !== 4 || s.gems < fireFee) return
  showRole(
    '确认升火',
    summary(
      '篝火升级 · 消耗 ' + fireFee + ' 晶石',
      compare('+' + s.camp, '+' + (s.camp + 1)),
      '晶石余额 ' + compare(s.gems, s.gems - fireFee),
    ) +
      '<div class="campButtons"><button class="frame subtle" onclick="visit(4)">取消</button><button class="gold" id="confirmFire" onclick="townAct(4)">确认升火</button></div>',
  )
}
function firePanel() {
  const reward = (n) => idleReward(7200, s.stage, n)
  const now = reward(s.camp),
    next = reward(s.camp + 1)
  return (
    summary(
      '离线与快速挂机加成 · 营火 +' + s.camp,
      compare('+' + s.camp * 10 + '%', '+' + (s.camp + 1) * 10 + '%'),
      `两小时金币 ${compare(comma(now.gold), comma(next.gold))}<br>两小时经验 ${compare(comma(now.xp), comma(next.xp))}`,
    ) +
    row(
      '添柴升火',
      shortage(fireFee, s.gems, '晶石', '公会委托') || '持有 ' + s.gems + ' 晶石',
      '升火 ' + gem + ' ' + fireFee,
      'reviewFire()',
      s.gems < fireFee,
    ) +
    row(
      '快速挂机 · 今日余 ' + s.fast + ' 次',
      '将当前 2 小时收益存入宝箱',
      s.fast ? '挂机' : '已用完',
      'quick()',
      !s.fast,
    ) +
    row(
      '远征宝箱 · 领取后返回冒险',
      '<span id="bankNow"></span>',
      '领取',
      'claim()',
      false,
      '',
      'campClaim',
    )
  )
}
function tavernPanel() {
  const active = home.buddy
  return (
    summary(
      '已招募 ' + home.party.length + ' / ' + buddies.length + ' · 同时出战 1 位',
      active < 0 ? '暂无伙伴出战' : buddies[active],
      active < 0 ? '招募后立即出战，切换免费' : perks[active],
    ) +
    buddies
      .map((name, k) => {
        const hired = home.party.includes(k),
          missing = !hired && shortage(hireFee, s.gold)
        return row(
          name,
          perks[k] + (missing ? '<br>' + missing : ''),
          active === k ? '✓ 助战中' : hired ? '免费出战' : '招募 ' + coin + ' ' + hireFee,
          'hire(' + k + ')',
          active === k || !!missing,
          campState.portraits[k]
            ? `<img alt="" class="tface" src="${campState.portraits[k]}">`
            : '',
        )
      })
      .join('')
  )
}
function guildPanel() {
  return (
    resetNote('距午夜重置 · 请及时领奖') +
    jobs
      .map((title, k) =>
        row(
          title + '　<span id="q' + k + '"></span>',
          `<div class="tprog"><div id="jobBar${k}"></div></div>${k === 2 ? '讨伐首领' : '击败敌人'} · ${['金币 +350', '晶石 +3', '晶石 +5'][k]}`,
          '领取',
          'guildClaim(' + k + ')',
          false,
          '',
          'claim' + k,
        ),
      )
      .join('')
  )
}
const panels = [towerPanel, minePanel, forgePanel, shopPanel, firePanel, tavernPanel, guildPanel]
function visit(j) {
  if (runtime.page !== 4 || result || !panels[j]) return
  campState.building = j
  daily()
  localDay()
  campState.panelDay = home.day
  accrue()
  showRole(landmarks[j], panels[j]())
  campState.lastTown = -1
  refreshTown()
}
export { visit, refreshTown, enterTown, reviewPurchase }
