import { combo } from '../combat/motion.js'
import { phase, fighterX } from '../combat/impacts.js'
import { woods } from '../render/scenery.js'
import { grove } from '../render/bosses.js'
import { mobs, result } from '../combat/encounter.js'
import { eq } from '../equipment/catalog.js'
import { wardrobe } from '../character/wardrobe.js'
import { power, points, details } from '../character/panel.js'
import { visibleItems } from '../equipment/bag.js'
import { plan, currentBuild } from '../skills/model.js'
import { D } from '../ui/dom.js'
import { regions, area, lord } from '../world/model.js'
import { tabs, names, modes } from '../ui/navigation.js'
import { hud } from '../ui/hud.js'
import { draw } from '../render/battle.js'
import { s } from './save.js'
import { step } from '../combat/tick.js'
import { campState, encounter, runtime, mapState, skillState, bagState } from './session.js'
import { home, accrue, landmarks, mineRate, mineCap, coords } from '../camp/model.js'
let last = 0,
  ui = 0
function advanceTime(ms) {
  home.stamp -= ms
  accrue()
  campState.lastTown = -1
  while (ms > 0) {
    let d = Math.min(16, ms)
    step((d * s.speed) / 1000)
    ms -= d
  }
  draw()
  hud()
}
window.render_game_to_text = () =>
  JSON.stringify({
    page: runtime.page === 9 ? '世界地图' : tabs[runtime.page],
    region: regions[area()],
    lord: lord(),
    destination: mapState.destination,
    townView:
      runtime.page === 4
        ? {
            building: D.open ? landmarks[campState.building] : null,
            rate: mineRate(),
            capacity: mineCap(),
            coordsPercent: coords,
          }
        : null,
    skills: {
      tab: skillState.skillTab,
      pick: skillState.pick,
      active: plan().a.map((i) => names[i]),
      passive: plan().p.map((i) => names[i]),
    },
    inventory:
      runtime.page === 1
        ? {
            category: bagState.category,
            quality: bagState.quality,
            slot: bagState.slot,
            upgrades: bagState.upgrades,
            order: bagState.order,
            selected: bagState.selected,
            batch: bagState.batch,
            marked: [...bagState.marked],
            ids: visibleItems(),
          }
        : null,
    power: power(),
    points: points(),
    stats: details(),
    ...s,
    appearance: wardrobe.growthState(),
    motion: {
      className: modes[s.mode],
      weapon: eq[s.gear[0]][0],
      enemyActions: mobs.map((m) => grove.mode(m)),
      grove: !area() || grove.active() ? mobs.map((m) => grove.mode(m)) : null,
      finale: grove.active(),
      run: woods.read(),
      forest: area() ? null : woods.read(),
      spells: runtime.fx
        .filter((f) => f.id != null)
        .map((f) => ({
          name: names[f.id],
          path: f.path,
          targets: f.targets,
          progress: +((runtime.t - f.t) / f.life).toFixed(2),
        })),
      phase: phase(),
      x: fighterX(),
      combo: combo % 3,
      bursts: runtime.fx.filter((f) => f.impact).length,
      damageText: runtime.fx.filter((f) => f.v != null).map((f) => f.v),
    },
    enemy: runtime.e,
    mobs,
    result,
    combat: encounter.report,
    synergy: {
      name: currentBuild()?.name ?? null,
      resolve: encounter.resolve,
      slashes: encounter.slashes,
    },
    cool: runtime.cool,
    shield: runtime.shield,
    wait: runtime.wait,
    coordinates: '400x400 top left, player 96,322 enemies x,322',
  })
// Offline rewards account for hidden time. Do not tick that interval again on resume.
document.addEventListener('visibilitychange', () => {
  last = performance.now()
})
function frame(now) {
  if (!document.hidden && now - last >= 30) {
    let d = Math.min(200, now - last)
    last = now
    while (d > 0) {
      step((Math.min(d, 16) * s.speed) / 1000)
      d -= 16
    }
    draw()
    if (now - ui > 100) {
      hud()
      ui = now
    }
  }
  requestAnimationFrame(frame)
}
export { frame, advanceTime }
