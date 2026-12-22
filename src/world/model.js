import { eq, rank, tiles } from '../equipment/catalog.js'
import { s } from '../core/save.js'
import { $ } from '../ui/dom.js'
const world = $('#world'),
  regions = ['低语森林', '遗忘矿坑', '月影墓园', '熔岩深谷', '极寒雪山'],
  lords = ['紫冠树王', '晶岩巨像', '亡魂领主', '熔火炎魔', '霜翼冰龙'],
  signs = [
    '蓄力重击，注意开启守护',
    '每 8 秒硬化 2 秒，减伤 45%',
    '每 6 秒恢复 4% 最大生命',
    '半血以下伤害提升 35%',
    '寒气使普攻间隔延长 25%',
  ],
  beasts = ['古树精、史莱姆', '晶甲虫、矿鼠', '骷髅剑士、幽灵', '熔岩狼、火蝠', '雪怪、冰灵'],
  locations = [
    [24, 85],
    [76, 74],
    [32, 50],
    [77, 29],
    [32, 19],
  ]
const region = (n = s.stage) => Math.min(4, Math.floor((n - 1) / 3)),
  code = (n) => (n > 15 ? '雪境 ' + (n - 15) : region(n) + 1 + '-' + (((n - 1) % 3) + 1)),
  area = () => region(),
  lord = () => lords[area()]
s.explore ??= { furthest: s.stage, marks: {}, complete: s.stage > 15 }
const road = s.explore
road.vault ??= []
road.marks ??= {}
road.furthest = Math.max(s.stage, road.furthest || 1, road.complete ? 16 : 1)
const firstGems = 5
const cleared = (n = s.stage) => n < road.furthest
const progress = (n) => (n === s.stage ? s.count : road.marks[n] || 0)
const bossReady = (n = s.stage) => cleared(n) || progress(n) >= 5
function moveStage(n) {
  if (n === s.stage) return
  road.marks[s.stage] = s.count
  s.count = progress(n)
  s.stage = n
}
let headshots = []
const relics = [
  ['森王之戒', 2, 19, 7],
  ['晶岩重盾', 5, 15, 11],
  ['夜魂吊坠', 4, 9, 10],
  ['焚城之刃', 0, 150, 1],
  ['冰龙战甲', 1, 1150, 6],
]
relics.forEach(([name, k, v, tile], j) => {
  let key = 'zone' + j
  eq[key] = [name, k, v]
  rank[key] = 4
  tiles[key] = tile
})
export {
  firstGems,
  cleared,
  progress,
  bossReady,
  moveStage,
  world,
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
  lord,
}
