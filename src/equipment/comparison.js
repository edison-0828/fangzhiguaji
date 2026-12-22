import { s } from '../core/save.js'
import { details, power, item } from '../character/panel.js'
import { crest } from '../ui/insignia.js'
import { currentBuild } from '../skills/model.js'
import { assess, tierRequirement } from './rating.js'
import { effects, traitText, tierText, setInfo, traitCap } from './traits.js'
import { baseId } from './state.js'
import { previewGear, pieces, traits, setOf, isPrime } from './items.js'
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
  return [['战力', power()], ...details().slice(0, 7)]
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
  const check = assess(id),
    k = eq[id][1],
    old = s.gear[k],
    same = old === id
  function tile(j, title) {
    const q = rank[j]
    return `<div class="compareTile" style="--quality:${colors[q]}">
  <small>${title} · ${grades[q]}${isPrime(j) ? '<b class="prime"> ★极品</b>' : ''}</small>${item(j)}
  <strong>${eq[j][0]}</strong>
  <span>${affix[k]} +${eq[j][2]}${unitFor(k)}</span>
  <div class="rollList">${
    traits(j)
      .map((t) => {
        const [i, v] = t,
          cap = traitCap(q, i)
        return (
          '<small>' +
          traitText(t) +
          (s.copies[j]?.traits && i < 4
            ? v === cap
              ? '<b class="prime"> 满</b>'
              : '<span class="cap">/' + cap + '</span>'
            : '') +
          '</small>'
        )
      })
      .join('') || '<small>无附加词缀</small>'
  }</div>
  ${setOf(j) ? '<b class="setName">' + setInfo(setOf(j)).set + '套</b>' : ''}
  ${rank[j] === 3 && s.copies[j]?.traits ? '<small>史诗 · 首词条满值</small>' : ''}
  ${effects[baseId(j)] ? '<small class="relicPower">' + effects[baseId(j)] + '</small>' : ''}</div>`
  }
  const sets = [...new Set([setOf(old), setOf(id)].filter(Boolean))]
    .sort((a, b) => Number(b === currentBuild()?.id) - Number(a === currentBuild()?.id))
    .map((key) => {
      const b = setInfo(key),
        before = pieces(key),
        after = previewGear(id, () => pieces(key))
      return `<div class="setPreview"><strong>${crest(b.source)}${b.set}套 · ${b.name}　${before}${same ? '' : ' → ' + after} 件</strong>${tierText(
        key,
      )
        .map((t, i) => {
          const n = (i + 1) * 2
          const need = tierRequirement(key, n)
          if (need) return '<small>◇ ' + n + ' 件 · ' + t + '（' + need + '）</small>'
          return (
            '<small class="' +
            (after >= n ? 'up' : before >= n ? 'down' : '') +
            '">' +
            (after >= n ? (before < n ? '激活' : '✓') : before >= n ? '失效' : '◇') +
            ' ' +
            n +
            ' 件 · ' +
            t +
            '</small>'
          )
        })
        .join('')}</div>`
    })
    .join('')
  const summary = same
    ? ''
    : `<div class="ratingBox ${check.warning ? 'caution' : ''}"><strong>${check.warning ? '⚠ ' + check.warning : check.benefit ? '◆ ' + check.benefit : check.fit}</strong><div>输出 <b class="${tone(check.output)}">${signed(check.output)}</b>　生存 <b class="${tone(check.survival)}">${signed(check.survival)}</b></div></div>`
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
    `${summary}<div class="gearScroll"><div class="compareTiles">${tile(old, '已穿戴')}${same ? '' : tile(id, '待穿戴')}</div>
 ${same ? '' : '<div class="deltas">' + rows + '</div>'}
 ${sets}<p class="compareNote">${note}${same ? '' : ' · 输出与生存为估算分'}</p></div>
 <div class="gearActions"><button class="frame" onclick="${fromRole ? 'roleSlot(' + k + ')' : 'dismissSheet()'}">${fromRole ? '返回列表' : '返回背包'}</button>
 ${same ? '' : '<button class="' + (check.warning ? 'frame danger' : 'gold') + '" onclick="equip(' + k + ',' + id + ')">' + (check.warning ? '仍然穿戴' : '穿戴装备') + '</button>'}</div>`,
  )
}
