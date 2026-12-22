import { s } from '../core/save.js'
import { details, power, item } from '../character/panel.js'
import { previewGear, modText } from './items.js'
import { unitFor, locked, valueOfOre } from './state.js'
import { eq, colors, rank, slots, grades, affix } from './catalog.js'
import { comma } from '../ui/format.js'
import { openSheet } from '../ui/dialog.js'

export function signed(n) {
  return (n > 0 ? '+' : '') + comma(n)
}
export function tone(n) {
  return n > 0 ? 'up' : n < 0 ? 'down' : 'neutral'
}
function readStats() {
  return [['战力', power()], ...details().slice(0, 6)]
}
export function changes(id) {
  const current = readStats()
  const next = previewGear(id, readStats)
  return current.flatMap(([label, value], index) => {
    const after = next[index][1]
    if (index && value === after) return []
    const diff = parseFloat(after) - parseFloat(value)
    const unit = String(value).endsWith('%') ? '%' : ''
    return [{ label, value, after, diff, unit }]
  })
}
export function gearCompare(id, fromRole = false) {
  if (!s.bag.includes(id)) return
  const k = eq[id][1],
    old = s.gear[k],
    same = old === id
  function tile(j, title) {
    const q = rank[j]
    return `<div class="compareTile" style="--quality:${colors[q]}">
  <small>${title} · ${grades[q]}</small>${item(j)}
  <strong>${eq[j][0]}</strong>
  <span>${affix[k]} +${eq[j][2]}${unitFor(k)}</span>
  <small>${modText(j)}</small></div>`
  }
  const rows = changes(id)
    .map(
      ({ label, value, after, diff, unit }) =>
        `<div><span>${label}</span><b>${value}</b><span>→</span><b>${after}</b><strong class="${tone(diff)}">${signed(diff)}${unit}</strong></div>`,
    )
    .join('')
  const note = same
    ? '此装备正在穿戴，无法分解'
    : locked(id)
      ? '已锁定，穿戴后仍保留锁定'
      : '分解可得 ' + valueOfOre(id) + ' 铁矿石'
  openSheet(
    slots[k] + (same ? '详情' : '对比'),
    `<div class="compareTiles">${tile(old, '已穿戴')}${same ? '' : tile(id, '待穿戴')}</div>
 ${same ? '' : '<div class="deltas">' + rows + '</div>'}
 <p class="compareNote">${note}</p>
 <div class="gearActions"><button class="frame" onclick="${fromRole ? 'roleSlot(' + k + ')' : 'dismissSheet()'}">${fromRole ? '返回列表' : '返回背包'}</button>
 ${same ? '' : '<button class="gold" onclick="equip(' + k + ',' + id + ')">穿戴装备</button>'}</div>`,
  )
}
