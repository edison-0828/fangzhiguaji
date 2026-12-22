import { campState } from '../core/session.js'
import { slotsUsed } from '../equipment/items.js'
import { s } from '../core/save.js'
import { $ } from '../ui/dom.js'
const town = $('#town'),
  tc = $('#tFx').getContext('2d'),
  landmarks = ['魔法塔', '矿洞', '铁匠铺', '商店', '篝火', '酒馆', '冒险公会'],
  coords = [
    [23, 32],
    [79, 34],
    [19, 55],
    [83, 54],
    [50, 63],
    [23, 86],
    [77, 86],
  ]
s.village ??= { mine: 1, ore: 2, stamp: Date.now(), tower: 0, party: [], buddy: -1 }
const shopLimit = 3,
  hireFee = 650,
  fireFee = 10,
  towerMax = 5,
  mineMax = 6
const home = s.village,
  buddies = ['巡林人 · 艾拉', '橘猫 · 麦穗', '锻造师 · 布鲁'],
  perks = ['普攻暴击率 +5%', '击败敌人额外恢复 50 生命', '攻击力 +25'],
  shopIDs = [1, 4, 0, 2, 5],
  prices = [120, 220, 300, 850, 850],
  lots = [1, 1, 4, 1, 1],
  targets = [10, 40, 1],
  jobs = ['清理林道', '守卫营地', '讨伐首领']

function localDay() {
  let today = new Date().toDateString()
  if (home.day !== today) {
    home.day = today
    home.jobs = [0, 0, 0]
    home.paid = [false, false, false]
    home.sales = [0, 0, 0, 0, 0]
  }
}
function quest(boss) {
  localDay()
  for (let j = 0; j < 3; j++)
    if (j !== 2 || boss) home.jobs[j] = Math.min(targets[j], home.jobs[j] + 1)
}
const mineRate = (level = home.mine) => 6 + 3 * (level - 1),
  mineCap = (level = home.mine) => 12 * mineRate(level),
  mineFee = () => 650 * home.mine,
  towerFee = () => 800 * (home.tower + 1)
function accrue(now = Date.now()) {
  let elapsed = Math.max(0, Math.min(43200000, now - home.stamp))
  home.ore = Math.min(mineCap(), home.ore + (elapsed * mineRate()) / 3600000)
  home.stamp = Math.max(home.stamp, now)
}
function hasSpace(i) {
  return s.stock[i] || s.socket === i || slotsUsed() < s.capacity
}
function villageTime() {
  return (campState.townTime % 180) / 180
}
export {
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
  hasSpace,
  tc,
  town,
  quest,
  coords,
}
