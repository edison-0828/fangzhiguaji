import { rank } from './catalog.js'
import { s } from '../core/save.js'
import { $ } from '../ui/dom.js'
const pack = $('#pack'),
  cats = ['全部', '装备', '材料', '消耗品', '宝石'],
  goods = ['铁矿石', '生命药剂', '红宝石', '金锭', '净化药剂', '蓝宝石'],
  attr = ['攻击', '生命', '暴击率'],
  unitFor = (i) => ([2, 4, 5, 7].includes(i) ? '%' : ''),
  rollUnit = (i) => (i === 2 ? '%' : '')
let pendingOrder = ['默认', '品质', '最新', '战力']
const worn = (j) => s.gear.includes(j),
  baseId = (j) => s.copies[j]?.base ?? j,
  locked = (j) => s.locks.includes(j),
  safeItem = (j) => s.bag.includes(j) && !locked(j) && !worn(j),
  valueOfOre = (j) => [1, 2, 4, 7, 12][rank[j]]
export {
  goods,
  pack,
  baseId,
  attr,
  rollUnit,
  valueOfOre,
  worn,
  cats,
  pendingOrder,
  locked,
  safeItem,
  unitFor,
}
