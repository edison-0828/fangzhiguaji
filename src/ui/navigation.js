import { icon } from './dom.js'
import { skillPic } from '../skills/model.js'
let icons = [0, 1, 2, 3].map(skillPic)
export { tabs, names, modes, cd } from '../skills/catalog.js'

let coin = icon(579, 12, 47, 51, '5cqw'),
  gem = icon(580, 76, 46, 58, '5cqw'),
  chest = icon(46, 1193, 323, 174, '32cqw')

export { coin, gem, chest, icons }
