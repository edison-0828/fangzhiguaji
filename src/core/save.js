// Keep the forestV1 key and add defaults when upgrading existing saves.
let s = {
  lv: 28,
  xp: 0,
  gold: 2680,
  gems: 28,
  stage: 1,
  count: 0,
  total: 0,
  bank: 0,
  ex: 0,
  time: 0,
  hp: 2100,
  auto: true,
  speed: 1,
  mode: 0,
  forge: 0,
  camp: 0,
  gear: [0, 1, 3],
  bag: [0, 1, 3, 4],
  sound: true,
  last: Date.now(),
}
try {
  Object.assign(s, JSON.parse(localStorage.forestV1 || '{}'))
} catch {}
export { s }
