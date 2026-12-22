import { setInfo, effects } from '../equipment/traits.js'
import { payout } from '../core/balance.js'
import { item } from '../character/panel.js'
import { affix } from '../equipment/catalog.js'
import { unitFor } from '../equipment/state.js'
import { openSheet } from '../ui/dialog.js'
import { supply, slotsUsed } from '../equipment/items.js'
import { save } from '../core/persistence.js'
import {
  area,
  firstGems,
  cleared,
  progress,
  bossReady,
  moveStage,
  road,
  region,
  regions,
  locations,
  beasts,
  code,
  headshots,
  lords,
  signs,
  relics,
} from './model.js'
import { s } from '../core/save.js'
import { D, $ } from '../ui/dom.js'
import { panel } from '../ui/pages.js'
import { icon } from '../ui/action-icon.js'
import { toast } from '../ui/feedback.js'
import { encounter, runtime, mapState } from '../core/session.js'
import { result, spawn, challenge } from '../combat/encounter.js'
function mapOpen() {
  if (result || encounter.dead) return
  if (runtime.e.b) return toast('请先结束首领挑战', 'error')
  panel(9)
}
function showMap() {
  D.close()
  $('#toast').textContent = ''
  mapState.destination = s.stage
  paintMap()
}
function chooseRegion(j) {
  if (!Number.isInteger(j) || j < 0 || j >= regions.length) return
  D.close()
  selectRoad(
    j === area()
      ? s.stage
      : Math.max(j * 3 + 1, Math.min(road.furthest, j === 4 ? road.furthest : j * 3 + 3)),
  )
}
function selectRoad(n) {
  if (!Number.isSafeInteger(n) || n < 1 || n > Math.max(15, road.furthest)) return
  mapState.destination = n
  paintMap()
  if (n > road.furthest) toast('未解锁 · 先通关 ' + code(n - 1), 'info')
  else
    toast((n === s.stage ? '当前挂机 · ' : '预览 · ') + regions[region(n)] + ' ' + code(n), 'info')
}
function travel(fight = false) {
  const n = mapState.destination
  if (
    runtime.page !== 9 ||
    !Number.isSafeInteger(n) ||
    n < 1 ||
    n > road.furthest ||
    result ||
    runtime.e.b
  )
    return
  if (encounter.dead) return toast('正在休整，请稍后再试', 'error')
  if (fight && !bossReady(n)) return toast('先清怪解锁首领', 'error')
  const moved = n !== s.stage
  if (moved) {
    moveStage(n)
    if (!fight) spawn()
    save()
  }
  $('#toast').textContent = ''
  if (fight) {
    challenge()
    toast('已开战 · ' + lords[region(n)] + ' ' + code(n), 'info')
  } else {
    panel(2)
    toast((moved ? '已前往' : '继续挂机 · ') + regions[region(n)] + ' ' + code(n), 'success')
  }
}
function relicStat(z) {
  const [, slot, value] = relics[z]
  return affix[slot] + ' +' + value + unitFor(slot)
}
function showDrops() {
  if (runtime.page !== 9 || result) return
  const pending = road.vault.length
  const space = Math.max(0, s.capacity - slotsUsed())
  const actions = pending
    ? `<div class="relicActions"><button class="frame" onclick="panel(1)">整理背包</button>
    <button class="gold" id="claimRelics" onclick="collectRelics()" ${space ? '' : 'disabled'}>${space ? '补领 ' + Math.min(space, pending) + ' 件' : '背包已满'}</button></div>`
    : ''
  const counts = Array(regions.length).fill(0)
  for (const z of road.vault) counts[z]++
  const list = relics
    .map(([name], z) => {
      const open = z <= region(road.furthest),
        completed = Math.min(z * 3 + 3, road.furthest - 1)
      const target = completed > z * 3 ? completed : z * 3 + 1
      return `<button class="relicRow" data-relic="${z}" onclick="dismissSheet();selectRoad(${target})">
      ${item('zone' + z)}<div><strong>${name}</strong> · ${relicStat(z)}<small>${regions[z]} · ${lords[z]}</small><small class="relicPower">${effects['zone' + z]}</small></div>
      <span>${counts[z] ? '<b>待领 ×' + counts[z] + '</b>' : ''}${open ? (target < road.furthest ? '可再战' : '前线') : '未解锁'} ›</span></button>`
    })
    .join('')
  openSheet(
    '首领掉落图鉴',
    `<div class="relicBook"><button class="frame focusLink" onclick="focusPanel()">套装追踪 · ${setInfo(s.focusSet)?.set || '随机'}　›</button><p>首领必掉本区传说，含 4 条随机词缀。点击装备定位关卡。</p>
  <div class="relicSummary">待补领 ${pending} 件 · 背包空位 ${space}</div>${actions}${list}</div>`,
  )
}
function refreshMapProgress() {
  const n = mapState.destination
  const button = $('#mapChallenge')
  if (!button) return
  const ready = bossReady(n)
  const status = cleared(n) ? '已通关' : ready ? '首领就绪' : '清怪 ' + progress(n) + '/5'
  if ($('#mapCount').textContent !== status) $('#mapCount').textContent = status
  const label = cleared(n) ? '再战首领' : ready ? '挑战首领' : '还差 ' + (5 - progress(n)) + ' 只'
  if (button.textContent !== label) {
    button.innerHTML = (ready ? icon('sword') : '') + label
    button.disabled = !ready
    button.className = ready ? 'gold' : 'frame'
    $('#mapTravel').innerHTML = icon('flag') + (n === s.stage ? '返回战斗' : '前往挂机')
    $('#mapTravel').className = ready ? 'frame' : 'gold'
  }
}
function paintMap() {
  const n = mapState.destination,
    z = region(n),
    best = road.furthest,
    locked = n > best
  const pending = road.vault.length
  $('#charted').innerHTML =
    `<button class="frame" data-active="${!!pending}" onclick="showDrops()">${pending ? '待领 ' + pending : '掉落图鉴'}</button>`
  $('#land').innerHTML = regions
    .map((name, j) => {
      const sealed = j > region(best),
        current = j === area(),
        done = j < region(best) || (j === 4 && road.complete)
      return `<button id="zone${j}" class="node ${j === z ? 'focus' : ''} ${current ? 'active' : ''} ${sealed ? 'locked' : ''}"
      aria-pressed="${j === z}" aria-label="${name}${current ? ' 当前区域' : ''}${sealed ? ' 未解锁' : ''}"
      style="left:${locations[j][0]}%;top:${locations[j][1]}%" onclick="chooseRegion(${j})">
      <span>${sealed ? '<div class="pinlock">' + supply(7) + '</div>' : done ? '✓ ' : ''}${name}${current ? '<small>当前 ' + code(s.stage) + '</small>' : ''}</span></button>`
    })
    .join('')
  $('#land').insertAdjacentHTML(
    'beforeend',
    '<button class="frame" id="frontier" onclick="selectRoad(road.furthest)">前线 ' +
      code(best) +
      ' ›</button>',
  )
  const stages = [1, 2, 3].map((k) => z * 3 + k)
  if (z === 4 && best > 15) stages.push(best)
  const done = Math.max(0, Math.min(3, best - 1 - z * 3))
  $('#zoneTitle').innerHTML =
    `<strong>${regions[z]} <small>通关 ${done}/3</small></strong><small>${beasts[z]}</small>`
  $('#roads').innerHTML = stages
    .map(
      (k) =>
        `<button data-stage="${k}" aria-pressed="${n === k}" aria-current="${k === s.stage ? 'step' : 'false'}" class="frame ${k > best ? 'blocked' : ''}" onclick="selectRoad(${k})">${k === s.stage ? '挂机 · ' : k > best ? '◇ ' : cleared(k) ? '✓ ' : ''}${code(k)}</button>`,
    )
    .join('')
  const reward = payout(n, true),
    mob = payout(n)
  $('#zoneInfo').innerHTML = `${headshots[z] ? '<img alt="" src="' + headshots[z] + '">' : ''}
    <div><strong>${lords[z]}</strong>　${signs[z]}<br><small>讨伐宝箱 · 金币 +${reward.gold}　经验 +${reward.xp}</small></div>`
  $('#zoneLoot').innerHTML =
    `<button onclick="showDrops()">${item('zone' + z)}<div><strong>${relics[z][0]}</strong> · ${relicStat(z)}<small>每次必掉 · ${s.focusSet ? setInfo(s.focusSet).set + '套' : '随机套装'}</small></div>
    <span>${cleared(n) ? '首通已领' : '首通 +' + firstGems + ' 晶石'} ›</span></button>`
  $('#departRow').innerHTML = locked
    ? `<small>尚未解锁<br>通关 ${code(n - 1)} 后开放</small><button class="gold" onclick="selectRoad(road.furthest)">查看前线</button>`
    : `<small><b id="mapCount"></b><br>每只 +${mob.gold} 金币 / +${mob.xp} 经验</small>
    <button id="mapTravel" onclick="travel()">${n === s.stage ? '返回战斗' : '前往挂机'}</button><button id="mapChallenge" onclick="travel(true)"></button>`
  refreshMapProgress()
}
function updateScene() {
  let z = area(),
    scene = $('#scene')
  if (z !== mapState.viewZone) {
    mapState.viewZone = z
    if (z) {
      scene.dataset.region = z
      scene.style.setProperty('--bx', (z - 1) % 2 ? '100%' : '0%')
      scene.style.setProperty('--by', z > 2 ? '100%' : '0%')
    } else delete scene.dataset.region
  }
  if (headshots[z] && $('#king').getAttribute('src') !== headshots[z]) $('#king').src = headshots[z]
}
function clearStage() {
  let n = s.stage,
    first = n === road.furthest
  road.marks[n] = 0
  s.count = 0
  result.first = first
  result.gems = first ? firstGems : 0
  s.gems += result.gems
  if (first) {
    road.furthest = n + 1
    s.stage = n + 1
    if (n === 15) road.complete = true
    result.notice =
      n === 15
        ? '全境通关 · 无尽雪境开启'
        : n % 3 === 0 && n < 15
          ? '解锁新区域 · ' + regions[area()]
          : '前线推进至 ' + code(s.stage)
  } else result.notice = '重复讨伐完成 · 留在本关挂机'
}
export {
  showDrops,
  refreshMapProgress,
  updateScene,
  paintMap,
  clearStage,
  showMap,
  mapOpen,
  chooseRegion,
  selectRoad,
  travel,
}
