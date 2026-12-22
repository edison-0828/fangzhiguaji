// The fourth slot is disposable. The three player pages stay untouched.
export const builds = [
  {
    id: 1,
    set: '烬火',
    mode: 1,
    name: '灼烧引爆',
    source: '引爆',
    core: [1, 3, 9],
    a: [1, 3, 2, 0],
    p: [9, 8, 11],
    text: '旋涡叠 2 层火种，普攻叠 1 层。裁决命中灼烧目标，消耗全部火种，每层追加 85% 攻击伤害。',
    tip: '先施放烈焰旋涡，接一次普攻，再用圣光裁决引爆。火种上限 3 层，灼烧结束时清空。',
  },
  {
    id: 2,
    set: '磐石',
    mode: 2,
    name: '格挡反击',
    source: '反击',
    core: [2, 10],
    a: [2, 4, 0, 3],
    p: [10, 8, 11],
    text: '守护格挡后获得 1 层战意并立即反击。造成 140% 攻击伤害，每层再加 60%，保留原有反伤。',
    tip: '智能守护会迎击小怪，首领战优先挡重击。战意上限 3 层，反击间隔 0.5 秒。',
  },

  {
    id: 3,
    set: '逐风',
    mode: 0,
    name: '疾风连斩',
    source: '连斩',
    core: [0, 7, 8],
    a: [0, 7, 2, 3],
    p: [8, 11, 13],
    text: '疾风斩后，接下来 3 次普攻各追加一次 60% 攻击伤害的连斩。',
    tip: '连斩对另一名敌人追加 30% 攻击伤害。即将普攻时先消耗次数。',
  },
  {
    id: 4,
    set: '雷鸣',
    mode: 0,
    name: '雷电暴击',
    source: '落雷',
    core: [4, 13],
    a: [4, 3, 2, 0],
    p: [13, 8, 11],
    text: '普攻暴击或感电放电后召唤落雷，追加 90% 攻击伤害。',
    tip: '优先施放雷霆链击，配合鹰眼。落雷间隔 0.5 秒。',
  },
  {
    id: 5,
    set: '赤潮',
    mode: 1,
    name: '嗜血狂战',
    source: '狂袭',
    core: [6, 7, 12],
    a: [6, 7, 2, 0],
    p: [12, 8, 11],
    text: '血色利爪命中后追加 120% 攻击伤害，恢复狂袭实伤的 30%。施法前生命低于一半时伤害翻倍。',
    tip: '临近半血时，利爪会短暂等待受击。低于半血优先狂袭回血。',
  },
  {
    id: 6,
    set: '霜陨',
    mode: 2,
    name: '冰霜碎裂',
    source: '碎裂',
    core: [5, 0, 11],
    a: [5, 0, 4, 3],
    p: [11, 8, 10],
    text: '普攻或疾风斩击碎全体冻结目标，各追加 300% 攻击伤害，保留攻击延迟。',
    tip: '冰晶骤雨后优先疾风斩。强敌重击频繁时，可将雷霆链击换为守护。',
  },
]
export const tags = [
  '速攻',
  '灼烧',
  '护盾',
  '引爆',
  '感电',
  '冰冻',
  '吸血',
  '斩杀',
  '攻击',
  '增燃',
  '减伤',
  '冷却',
  '回复',
  '暴击',
]
export function hasSkill(page, id) {
  return (id < 8 ? page.a : page.p).includes(id)
}
export function activeBuild(mode, page) {
  let chosen = null
  for (const b of builds)
    if (
      b.mode === mode &&
      b.core.every((id) => hasSkill(page, id)) &&
      (!chosen || page.a.indexOf(b.core[0]) < page.a.indexOf(chosen.core[0]))
    )
      chosen = b
  return chosen
}
export function trialPage(build) {
  return {
    a: [...build.a],
    p: [...build.p],
    order: [0, 1, 2, 3],
    rules: [0, 0, 5, 0, 0, 0, build.id === 5 ? 0 : 1, 0],
    paths: Array(8).fill(0),
  }
}
export function addEmbers(m, count) {
  m.embers = Math.min(3, (m.embers || 0) + count)
}
export function detonate(m, attack) {
  if (!m.h || !m.burn || !m.embers) return 0
  const n = Math.round(attack * m.embers * 0.85)
  m.embers = 0
  return n
}
export function counter(state, attack) {
  state.resolve = Math.min(3, (state.resolve || 0) + 1)
  return Math.round(attack * (1.4 + state.resolve * 0.6))
}
