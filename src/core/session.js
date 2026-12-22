// Ephemeral state shared across systems. Never serialize this object graph.
import { s } from './save.js'
const campState = {
  panelDay: null,
  building: -1,
  townTime: 0,
  lastTown: -1,
  folks: null,
  portraits: [],
}
const skillState = { skillTab: 0, pick: 0 }
const bagState = {
  category: 0,
  quality: -1,
  slot: -1,
  set: 0,
  upgrades: false,
  order: 0,
  selected: null,
  batch: false,
  marked: new Set(),
  review: [],
}
const mapState = { destination: s.stage, landSheet: null, viewZone: -1 }
const runtime = {
  t: 0,
  e: undefined,
  wait: 0,
  hit: 0,
  shield: 0,
  castDuration: [],
  cool: s.skillTimers || [0, 2, 5, 8, 0, 0, 0, 0],
  fx: [],
  page: 2,
  tid: undefined,
  audio: undefined,
}
const encounter = {
  hurt: -1,
  dead: 0,
  elapsed: 0,
  resolve: 0,
  report: null,
  cause: '',
  held: false,
}
const rewards = { offline: '' }
const motion = { settled: false, flashAlpha: 0, shakeAt: -10 }
const dialogs = { bagPending: false }
export { campState, runtime, skillState, encounter, mapState, bagState, dialogs, rewards, motion }
