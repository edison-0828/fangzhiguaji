import { payout } from '../core/balance.js'
import { item } from '../character/panel.js'
import { supply } from '../equipment/items.js'
import { hud } from '../ui/hud.js'
import { save } from '../core/persistence.js'
import {
  area,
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
import { toast, beep } from '../ui/feedback.js'
import { encounter, runtime, mapState } from '../core/session.js'
import { result, spawn } from '../combat/encounter.js'
function mapOpen() {
  if (result || encounter.dead) return
  if (runtime.e.b) return toast('请先结束首领挑战')
  panel(9)
}
function showMap() {
  D.close()
  $('#toast').textContent = ''
  mapState.destination = s.stage
  paintMap()
}
function chooseRegion(j) {
  mapState.destination =
    j === area() ? s.stage : Math.max(j * 3 + 1, Math.min(road.furthest, j * 3 + 3))
  paintMap()
}
function selectRoad(n) {
  mapState.destination = n
  paintMap()
}
function travel() {
  if (mapState.destination > road.furthest || result || runtime.e.b || encounter.dead) return
  if (mapState.destination !== s.stage) {
    road.marks[s.stage] = s.count
    s.stage = mapState.destination
    s.count = road.marks[s.stage] || 0
    spawn()
    save()
    beep(790)
  }
  $('#toast').textContent = ''
  panel(2)
  hud()
}
function paintMap() {
  let z = region(mapState.destination),
    locked = mapState.destination > road.furthest,
    best = road.furthest
  $('#charted').innerHTML = road.vault.length
    ? '<button class=gold onclick="collectRelics()">补领 ' + road.vault.length + '</button>'
    : '已开 ' + (region(best) + 1) + '/5'
  $('#land').innerHTML = regions
    .map(
      (name, j) =>
        '<button id=zone' +
        j +
        ' class="node ' +
        (j === z ? 'focus ' : '') +
        (j === area() ? 'active ' : '') +
        (j > region(best) ? 'locked' : '') +
        '" style="left:' +
        locations[j][0] +
        '%;top:' +
        locations[j][1] +
        '%" onclick="chooseRegion(' +
        j +
        ')"><span>' +
        (j > region(best)
          ? '<div class=pinlock>' + supply(7) + '</div>'
          : j < region(best) || (j === 4 && road.complete)
            ? '✓ '
            : '') +
        name +
        '</span></button>',
    )
    .join('')
  $('#zoneTitle').innerHTML = '<strong>' + regions[z] + '</strong><small>' + beasts[z] + '</small>'
  let stages = [1, 2, 3].map((n) => z * 3 + n)
  if (z === 4 && best > 15) stages.push(best)
  $('#roads').innerHTML = stages
    .map(
      (n) =>
        '<button class="' +
        (mapState.destination === n ? 'gold' : 'frame') +
        (n > best ? ' blocked' : '') +
        '" onclick="selectRoad(' +
        n +
        ')">' +
        (n > best ? '◇ ' : n < best ? '✓ ' : '') +
        code(n) +
        '</button>',
    )
    .join('')
  $('#zoneInfo').innerHTML =
    (headshots[z] ? '<img src="' + headshots[z] + '">' : '') +
    '<div><strong>' +
    lords[z] +
    '</strong> · ' +
    signs[z] +
    '<br>专属掉落　<strong>' +
    relics[z][0] +
    '</strong></div>' +
    item('zone' + z)
  $('#departRow').innerHTML =
    '<small>' +
    (locked
      ? '尚未解锁<br>通关 ' + code(mapState.destination - 1) + ' 后开放'
      : '每只怪物<br>金币 +' +
        payout(mapState.destination).gold +
        '　经验 +' +
        payout(mapState.destination).xp) +
    '</small><button class="' +
    (locked ? 'frame' : 'gold') +
    '" onclick="' +
    (locked ? 'selectRoad(road.furthest)' : 'travel()') +
    '">' +
    (locked ? '查看最远关卡' : mapState.destination === s.stage ? '返回战斗' : '前往挂机') +
    '</button>'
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
  s.gems += 5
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
export { updateScene, paintMap, clearStage, showMap, mapOpen, chooseRegion, selectRoad, travel }
