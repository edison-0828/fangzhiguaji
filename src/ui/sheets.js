import { region, headshots, lords, code, signs } from '../world/model.js'
import { result } from '../combat/encounter.js'
import { evo, branches, eff } from '../skills/model.js'
import { unitFor, worn, locked, valueOfOre } from '../equipment/state.js'
import { difference, modText } from '../equipment/items.js'
import { eq, colors, rank, grades, affix, slots } from '../equipment/catalog.js'
import { details, item, power, nav } from '../character/panel.js'
import { comma, timeText, compact } from './format.js'
import { $, D } from './dom.js'
import { s } from '../core/save.js'
import { chest, coin } from './navigation.js'
import { openSheet } from './dialog.js'
import { runtime, bagState } from '../core/session.js'
import { daily } from '../core/rewards.js'
function treasure() {
  daily()
  runtime.page = 7
  openSheet(
    '远征宝箱',
    '<div class="row reward">' +
      chest +
      '<div id=live></div></div><p id=killNote></p><div class=note id=latestDrops></div><div class=row><button class=frame onclick="quick()" ' +
      (s.fast ? '' : 'disabled') +
      '>快速挂机 2 小时 · ' +
      s.fast +
      '/2</button><button class=gold onclick="claim()">领取全部</button></div>',
  )
  updateChest()
}
function updateChest() {
  $('#live').innerHTML =
    '金币 <strong>+' + comma(s.bank) + '</strong><br>经验 <strong>+' + comma(s.ex) + '</strong>'
  $('#killNote').textContent = '在线击败 ' + comma(s.kills) + ' 只　·　离线最多累计 12 小时'
  $('#latestDrops').textContent = s.drops.length
    ? '近期入包　' + s.drops.slice(0, 5).join('、') + (s.drops.length > 5 ? ' 等' : '')
    : '装备掉落后会自动放入背包。'
}
function incomeHtml() {
  return (
    '<div>挂机收益 <small>' +
    timeText(s.time) +
    '</small></div><div class=payout><span>' +
    coin +
    ' <strong>+' +
    compact(s.bank) +
    '</strong></span><span><b>EXP</b> +' +
    compact(s.ex) +
    '</span></div>'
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
function gearCompare() {
  let j = bagState.selected,
    k = eq[j][1],
    a = s.gear[k],
    d = difference(j)
  function entry(x, label) {
    return (
      '<div class=row>' +
      item(x) +
      '<div class=grow><strong style="color:' +
      colors[rank[x]] +
      '">' +
      eq[x][0] +
      '</strong><br><small>' +
      grades[rank[x]] +
      ' · ' +
      affix[k] +
      ' +' +
      eq[x][2] +
      unitFor(k) +
      '<br>' +
      modText(x) +
      '</small></div><small>' +
      label +
      '</small></div>'
    )
  }
  openSheet(
    slots[k] + '对比',
    entry(a, '已穿戴') +
      (a !== j ? entry(j, '已选中') : '') +
      '<div class=note>' +
      (a !== j
        ? '战力　' +
          comma(power()) +
          ' → ' +
          comma(power() + d) +
          '　<span class="' +
          (d >= 0 ? 'up' : 'down') +
          '">' +
          (d >= 0 ? '+' : '') +
          d +
          '</span><br>'
        : '') +
      (worn(j)
        ? '穿戴中的装备不可分解'
        : locked(j)
          ? '装备已锁定，解锁后可分解'
          : '分解可得 ' + valueOfOre(j) + ' 铁矿石') +
      '</div>' +
      (a === j
        ? ''
        : '<button class=gold onclick="equip(' + k + ',' + j + ')">穿戴选中装备</button>'),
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
    fail =
      r.elapsed >= 60
        ? '时间耗尽，先强化武器或换用高伤害技能。'
        : '试试铁卫，或在重击预警时施放森之守护。'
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
        '</strong><br>晶石 +5 已到账<br>金币 +600、经验 +600 已存入宝箱</div><p>' +
        r.notice +
        '</p>'
      : '<div class=note>' + signs[z] + '<br>' + fail + '</div>') +
    '<button class=gold onclick="continueFight(false)">' +
    (r.win ? '继续冒险' : '返回战场') +
    '</button> ' +
    (r.win ? '' : '<button class=frame onclick="continueFight(true)">再次挑战</button>') +
    '</center>'
  D.showModal()
  $('#toast').textContent = ''
}
export { skillHint, statInfo, gearCompare, resultPanel, treasure, updateChest, incomeHtml }
