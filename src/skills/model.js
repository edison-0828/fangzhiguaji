import { pieces } from '../equipment/items.js'
import { activeBuild } from './builds.js'
import { cd } from './catalog.js'
import { home } from '../camp/model.js'
import { s } from '../core/save.js'
import { $ } from '../ui/dom.js'
const school = $('#school'),
  plans = ['清怪', '首领', '生存', '流派'],
  types = ['主动技能', '被动技能', '技能进化'],
  rules = ['就绪施放', '生命低于 60%', '敌人至少 2 只', '首领重击前', '仅手动', '智能守护'],
  branches = [
    ['穿风', '快剑'],
    ['焚野', '余火'],
    ['长庇', '复苏'],
    ['斩决', '光潮'],
    ['雷暴', '聚雷'],
    ['深寒', '碎冰'],
    ['汲取', '狂爪'],
    ['深渊', '回响'],
  ]
s.book ??= {
  id: 0,
  lv: Array(14).fill(1),
  pages: [
    { a: [0, 1, 2, 3], p: [8, 9, 11], order: [2, 1, 3, 0] },
    { a: [4, 0, 2, 3], p: [8, 11, 13], order: [2, 3, 0, 1] },
    { a: [5, 6, 2, 7], p: [10, 11, 12], order: [2, 1, 3, 0] },
  ],
}
const book = s.book,
  plan = () => book.pages[book.id],
  level = (i) => book.lv[i],
  pass = (i) => (plan().p.includes(i) ? level(i) : 0),
  evo = (i) => (level(i) >= 3 ? plan().paths[i] : 0)
for (let a of book.pages) {
  a.paths ??= Array(8).fill(0)
  a.rules ??= [0, 0, 5, 0, 0, 0, 1, 0]
}

export const currentBuild = () => activeBuild(s.mode, plan())
const upgradePrice = (lv, tower) => Math.round(lv * 250 * (1 - 0.05 * tower)),
  fee = (i) => upgradePrice(level(i), home.tower),
  eff = (i, l = level(i)) =>
    [180, 140, 400, 450, 270, 105, 195, 200, 12, 15, 3, 5, 65, 4][i] +
    (l - 1) * [22, 16, 65, 55, 32, 15, 24, 23, 5, 8, 1, 2, 30, 2][i]
const delay = (i) =>
  Math.round(
    (cd[i] - (evo(i) === 2 ? [0.9, 0, 0, 0, 0, 0, 0, 2][i] : 0)) *
      (100 - (pass(11) ? eff(11) : 0)) *
      0.1,
  ) / 10
const fireRatio = () => (s.mode === 1 ? 100 : 45) + (pass(9) ? eff(9) : 0)
function skillPic(i) {
  let y = [4, 308, 597, 882][i >> 2],
    h = [298, 281, 278, 293][i >> 2]
  return (
    '<i class=rune style="background-size:410% ' +
    125400 / h +
    '%;background-position:' +
    (((i % 4) * 313.5 + 4) * 100) / (1254 - 306) +
    '% ' +
    (y * 100) / (1254 - h) +
    '%"></i>'
  )
}
export const shockText = '感电5秒 · 普攻+1层，暴击+2层，3层追加80%攻击伤害'
function desc(i, l = level(i), compact = false) {
  let v = eff(i, l),
    x = i < 8 ? evo(i) : 0
  return [
    (x === 1 ? '全体' : '单体') + '伤害 ' + v + '%。',
    '全体伤害 ' +
      (x === 1 ? +(v * 1.6).toFixed(1) : v) +
      '%，灼烧 ' +
      (x === 2 ? 8 : 5) +
      ' 次，每次 ' +
      fireRatio() +
      '%。',
    '恢复 ' + (v + (x === 2 ? 350 : 0)) + ' 生命，护盾免伤 ' + (x === 1 ? 4 : 2.8) + ' 秒。',
    (x === 2 ? '全体' : '单体') + '伤害 ' + v + '%。' + (x === 1 ? '目标低于半血时翻倍。' : ''),
    '主目标 ' +
      (x === 2 ? v * 1.5 : v) +
      '% / 群 ' +
      (x === 1 ? v : v / 2) +
      '%。' +
      (compact ? '' : shockText),
    '冰击全体 ' +
      (x === 2 ? v * 2 : v) +
      '%，冰冻 ' +
      ((x === 1 ? 1.8 : 0.8) + (pieces(6) >= 4 ? 0.5 : 0)) +
      ' 秒。',
    '单体造成 ' +
      (x === 2 ? +(v * 1.6).toFixed(1) : v) +
      '% 伤害，恢复实际伤害的 ' +
      (x === 1 ? 75 : 35) +
      '%。',
    '漩涡造成 ' + v + '% 群伤。半血以下增伤 ' + (x === 1 ? 150 : 50) + '%。',
    '攻击力 +' + v + '。',
    '每次灼烧额外造成 ' + v + '% 攻击伤害。',
    '受到的伤害降低 ' + v + '%。',
    '全部主动技能冷却缩短 ' + v + '%。',
    '每次击败敌人额外恢复 ' + v + ' 生命。',
    '普攻暴击率增加 ' + v + '%。',
  ][i]
}
const pathText = [
  ['攻击所有敌人', '基础冷却缩短 0.9 秒'],
  ['直接伤害提高 60%', '灼烧增加 3 次'],
  ['免伤延长至 4 秒', '额外恢复 350 生命'],
  ['敌人低于半血时伤害翻倍', '裁决攻击所有敌人'],
  ['连锁伤害提高到 100%', '主目标伤害提高 50%'],
  ['冰冻延长 1 秒', '直接伤害翻倍'],
  ['伤害转治疗提高到 75%', '伤害提高 60%'],
  ['残血增伤改为 150%', '基础冷却缩短 2 秒'],
]
export {
  skillPic,
  plan,
  book,
  level,
  plans,
  types,
  delay,
  desc,
  fee,
  upgradePrice,
  branches,
  evo,
  pathText,
  rules,
  eff,
  pass,
  school,
  fireRatio,
}
