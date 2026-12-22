import { stylesBySource, crest } from './insignia.js'
import { comma } from './format.js'
const tones = {
  ...Object.fromEntries(Object.entries(stylesBySource).map(([k, [v]]) => [k, v])),
  普攻: '#ffca6c',
  灼烧: '#ff8e5e',
  感电: '#d2a0ff',
  反伤: '#80e1ad',
  烈焰旋涡: '#ff7564',
  冰晶骤雨: '#7bddff',
  雷霆链击: '#b9a0ff',
  圣光裁决: '#fff099',
  血色利爪: '#ff887d',
}
export function failureAdvice(r, page, auto, zone) {
  const t = r.stats,
    miss = t.heavy - t.heavyBlocked
  const guard = page.a.includes(2),
    smart = auto && [3, 5].includes(page.rules[2])
  let fact, tip
  if (r.reason === '时间耗尽') {
    fact = '还差 ' + comma(r.remaining) + ' 伤害 · 每秒约差 ' + comma(Math.ceil(r.remaining / 60))
    tip = !auto
      ? '开启自动施放，减少空转时间。'
      : t.enemyHealing
        ? '首领回血 ' + comma(t.enemyHealing) + '，试用雷电暴击集中输出。'
        : zone === 4
          ? '冰霜减慢普攻，试用灼烧引爆持续输出。'
          : '优先升级主力攻击技能，检查流派激活条件。'
  } else if (miss && t.heavyTaken >= t.taken * 0.4) {
    fact = '漏挡 ' + miss + ' 次重击 · 承伤 ' + comma(t.heavyTaken)
    tip = !guard
      ? '装入森之守护，设置为「智能守护」。'
      : !auto || page.rules[2] === 4
        ? '重击倒数变红时，手动点森之守护。'
        : !smart
          ? '把森之守护设为「智能守护」，留给重击。'
          : t.heavyBlocked
            ? '守护有冷却空档，试用铁卫或提高副手减伤。'
            : '优先升级减伤，预留生命应对首领重击。'
  } else {
    fact = '实际承伤 ' + comma(t.taken) + ' · 治疗 ' + comma(t.healing)
    tip =
      page.a.includes(6) && auto && page.rules[6] !== 1
        ? '把血色利爪设为生命低于 60% 时施放。'
        : '提高胸甲生命或副手减伤，避免连续受击倒下。'
  }
  return `<div class="reportAdvice"><strong>${r.reason}</strong><b>${fact}</b><div>${tip}</div></div>`
}
export function battleReport(r) {
  const { stats: t, elapsed } = r
  const { events: e } = t
  const bars = t.breakdown
    .map(
      ({ name, value, percent }) =>
        `<div class="damageRow" style="--tone:${tones[name] || '#86cfff'}"><span>${stylesBySource[name] ? crest(name) : ''}${name}</span><i><b style="width:${percent}%"></b></i><strong>${comma(value)}</strong><small>${percent}%</small></div>`,
    )
    .join('')
  const metrics = [
    ['暴击', (e.crit || 0) + ' 次 · ' + t.critRate + '%'],
    ['有效治疗', '+' + comma(t.healing)],
    ['实际承伤', comma(t.taken)],
    ['护盾格挡', (e.block || 0) + ' 次 · ' + comma(t.blocked)],
  ]
  return `<div class="reportTotals"><span>战斗时长<b>${elapsed} 秒</b></span><span>总伤害<b>${comma(t.damage)}</b></span><span>秒伤<b>${comma(t.dps)}</b></span></div>
 ${t.heavy ? `<div class="heavyTrack"><span>重击格挡 <b>${t.heavyBlocked} / ${t.heavy}</b></span><i><em style="width:${(100 * t.heavyBlocked) / t.heavy}%"></em></i><span>重击承伤 ${comma(t.heavyTaken)}</span></div>` : ''}
 <div class="damageChart"><div class="chartTitle">伤害来源<small>首领剩余生命 ${r.percent}%</small></div>
 ${bars || '<small>未造成伤害</small>'}</div>
 <div class="reportDefense">${metrics.map(([label, value]) => `<div>${label}<b>${value}</b></div>`).join('')}</div>
 ${e.burst || e.counter || e.link ? `<div class="linkLine">流派联动　${[e.burst ? '引爆 ' + e.burst + ' 次' : '', e.counter ? '反击 ' + e.counter + ' 次' : '', e.link ? '追加 ' + e.link + ' 次' : ''].filter(Boolean).join(' · ')}</div>` : ''}
 <details class="combatMore"><summary>战斗明细 · 普攻 ${e.attack || 0} 次　施法 ${e.cast || 0} 次</summary>
 <p>普攻暴击伤害 ${comma(t.criticalDamage)} · 受击 ${e.hurt || 0} 次<br>感电放电 ${e.full || 0} 次 · 低血量 ${e.low || 0} 次<br>首领恢复 ${comma(t.enemyHealing)} 生命</p>
 <small>暴击率按普攻次数计算。伤害与治疗只计实际生命变化，秒伤按游戏内战斗时间计算。</small></details>`
}
