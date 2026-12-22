import { builds } from '../skills/builds.js'
export const labels = ['攻击', '生命', '暴击', '攻速', '吸血', '减伤']
export const qualities = [1, 2, 3, 3, 4]
// Stat index, amount and the four-piece mechanic. Six pieces amplify only the named proc.
const tiers = {
  1: [0, 12, '灼烧伤害 +20%'],
  2: [5, 3, '格挡恢复 120 生命'],
  3: [3, 6, '疾风斩多储存 1 次连斩'],
  4: [2, 5, '感电初始层数 +1'],
  5: [4, 3, '狂袭吸血 30% → 50%'],
  6: [1, 180, '冰冻延长 0.5 秒'],
}
export function tierText(id) {
  const [i, n, mid] = tiers[id]
  return [traitText([i, n]), mid, setInfo(id).source + '伤害 +50%']
}
const scale = [2, 20, 1, 1, 1, 1]
export const traitCap = (q, i) => scale[i] * (i < 2 ? q + 2 : i < 4 ? 1 + Math.floor(q / 2) : 1)
export function premium(q, list) {
  // Fixed one-point affixes and the guaranteed epic roll never count as rare rolls.
  return (
    q >= 2 &&
    list.filter(([i, v], k) => i < 4 && (q !== 3 || k !== 0) && v === traitCap(q, i)).length >= 2
  )
}
export const effects = {
  2: '余烬 · 引爆伤害 +30%',
  4: '风语 · 连斩伤害 +30%',
  7: '王权 · 普攻暴击伤害 +30%',
  14: '坚守 · 格挡恢复 100 生命',
  17: '守望 · 反击伤害 +30%',
  zone0: '森雷 · 落雷伤害 +30%',
  zone1: '晶壁 · 格挡延长护盾 0.4 秒',
  zone2: '夜魂 · 狂袭伤害 +30%',
  zone3: '焚城 · 灼烧伤害 +25%',
  zone4: '冰龙 · 碎裂伤害 +30%',
}
export function rollTraits(q, random = Math.random) {
  const pool = [0, 1, 2, 3, 4, 5]
  return Array.from({ length: qualities[q] }, (_, index) => {
    const [id] = pool.splice(Math.floor(random() * pool.length), 1)
    const top = traitCap(q, id) / scale[id]
    const roll = q === 3 && index === 0 ? top : 1 + Math.floor(random() * top)
    return [id, roll * scale[id]]
  })
}
export function setInfo(id) {
  return builds.find((b) => b.id === id)
}
export const traitText = ([id, value]) => labels[id] + ' +' + value + (id >= 2 ? '%' : '')
export function tierBonus(i, total, id) {
  const tier = tiers[id]
  return total >= 2 && tier?.[0] === i ? tier[1] : 0
}
export function setAmount(gear, copies, id) {
  return gear.reduce((sum, j) => sum + Number(copies[j]?.set === id), 0)
}
export function gearMultiplier(source, gear, copies) {
  const relic = {
    引爆: 2,
    连斩: 4,
    反击: 17,
    落雷: 'zone0',
    狂袭: 'zone2',
    碎裂: 'zone4',
    灼烧: 'zone3',
  }[source]
  if (relic === undefined) return 1
  const b = builds.find((x) => x.source === source)
  const setBonus =
    source === '灼烧'
      ? setAmount(gear, copies, 1) >= 4
        ? 0.2
        : 0
      : b && setAmount(gear, copies, b.id) >= 6
        ? 0.5
        : 0
  const unique = gear.some((j) => (copies[j]?.base ?? j) === relic)
  return (1 + setBonus) * (unique ? (source === '灼烧' ? 1.25 : 1.3) : 1)
}
