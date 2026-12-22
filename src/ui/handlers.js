import { buildGuide, tryBuild } from '../skills/guide.js'
import { focusPanel, setFocus } from '../equipment/focus.js'
import { gearCompare } from '../equipment/comparison.js'
// Public entry points referenced by the HTML templates and button actions.
import { toast } from './feedback.js'
import { advanceTime } from '../core/loop.js'
import { save } from '../core/persistence.js'
import { road } from '../world/model.js'
import { claim, quick } from '../core/rewards.js'
import { settingsPage, dismissSheet, toggleOption } from './dialog.js'
import { D } from './dom.js'
import {
  categorySet,
  sortBag,
  filterBag,
  chooseItem,
  enterBag,
  filterSet,
  showUpgrades,
  setOrder,
  compareItem,
  lockItem,
} from '../equipment/bag.js'
import { collectRelics } from '../world/rewards.js'
import { equip } from '../equipment/upgrade.js'
import {
  switchBook,
  openType,
  rulePanel,
  toggleAuto,
  selectSpell,
  train,
  setPath,
  slotMenu,
  fitSpell,
  cycleRule,
  raiseRule,
} from '../skills/view.js'
import { visit, reviewPurchase, reviewFire } from '../camp/view.js'
import { s } from '../core/save.js'
import { cast } from '../skills/cast.js'
import { collectMine, townAct, buyTown, hire, guildClaim } from '../camp/actions.js'
import {
  expandPack,
  bulkSelect,
  confirmSalvage,
  pickupPanel,
  startBatch,
  useGood,
  salvage,
  expandNow,
} from '../equipment/actions.js'
import { talents, props, info, showPower, roleSlot, forgeRole, point } from '../character/panel.js'
import { wardrobe, classes } from '../character/wardrobe.js'
import { challenge, continueFight } from '../combat/encounter.js'
import { treasure } from './sheets.js'
import { mapOpen, chooseRegion, selectRoad, travel, showDrops } from '../world/map.js'
import { panel, goBack } from './pages.js'
Object.assign(window, {
  gearCompare,
  focusPanel,
  setFocus,
  buildGuide,
  tryBuild,
  showUpgrades,
  setOrder,
  toast,
  settingsPage,
  toggleOption,
  panel,
  goBack,
  mapOpen,
  showDrops,
  treasure,
  challenge,
  wardrobe,
  classes,
  talents,
  expandPack,
  collectMine,
  cast,
  s,
  visit,
  reviewPurchase,
  reviewFire,
  switchBook,
  openType,
  rulePanel,
  toggleAuto,
  selectSpell,
  train,
  setPath,
  slotMenu,
  fitSpell,
  cycleRule,
  raiseRule,
  props,
  info,
  showPower,
  roleSlot,
  equip,
  forgeRole,
  point,
  collectRelics,
  chooseRegion,
  selectRoad,
  categorySet,
  sortBag,
  filterBag,
  chooseItem,
  enterBag,
  bulkSelect,
  confirmSalvage,
  pickupPanel,
  startBatch,
  filterSet,
  useGood,
  compareItem,
  lockItem,
  D,
  salvage,
  expandNow,
  dismissSheet,
  claim,
  quick,
  continueFight,
  townAct,
  buyTown,
  hire,
  guildClaim,
  travel,
  road,
  save,
  advanceTime,
})
