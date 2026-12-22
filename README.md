# 永夜远征 · 竖屏 H5

竖屏像素风放置战斗 RPG，面向 TapTap H5。近期优先逐页打磨现有玩法、美术与操作体验，暂不扩展新系统。

## 开发交接

**最近一次功能提交为 [f2891c8](https://github.com/edison-0828/fangzhiguaji/commit/f2891c85aa47a62c0e76411b1c645058113065e5)。角色与背包已完成本轮优化，下一项是技能页。**

| 进度 | 已完成内容 | 主要入口 |
| --- | --- | --- |
| 第十四阶段及以前 | 五张地图跑动战斗、技能与职业、营地、世界地图、装备外观成长和试穿 | `src/render/`、`src/character/` |
| 挂机与成长调优 | 统一升级和离线收益计算，调整强化成本、怪物强度和背包扩容迁移，加入成长模拟 | `src/core/balance.js`、`src/core/yield.js`、`tests/pacing.js` |
| 战斗表现 | 场景氛围、技能与命中反馈、战斗飘字避让 | `src/render/atmosphere.js`、`src/render/label-layout.js`、`styles/feedback.css` |
| 角色与背包 | 可提升部位直达背包、强化预览、换装属性差值、组合筛选、低阶选择和分解保护 | `src/character/panel.js`、`src/equipment/comparison.js`、`src/equipment/bag.js`、`src/equipment/actions.js`、`styles/gear.css` |

上次已通过 6 项单元测试和 Chromium 触屏回归，检查过 390×844 与 320×568 两种竖屏布局。TapTap 真机验收仍待完成。

## 拉取后运行

使用 Node.js 22 和 npm。原开发目录为 `D:\放置挂机`，新电脑可使用任意目录。已有仓库时，在工作区干净的 `main` 分支执行 `git pull --ff-only origin main`。首次拉取可在 PowerShell 执行以下命令。

```powershell
git clone https://github.com/edison-0828/fangzhiguaji.git
Set-Location fangzhiguaji
npm ci
npm run build
```

`dist/` 未纳入版本控制。构建后双击 `dist/index.html` 即可离线试玩。拉取更新后如依赖有变化，先执行 `npm ci`。修改源码后可双击 `build.cmd` 重新构建，成功后才覆盖上一次的 HTML。

## 下一轮 · 技能页（待开发）

从底部「技能」进入。当前已有 8 个主动技能、6 个被动技能和清怪、首领、生存三套方案。各方案共用技能等级，分别保存技能槽位、进化分支、施放规则与顺序。已有升级提示、3 级进化和 5 级上限，后续沿用现有数值与存档结构。

第一步先对照 `src/ui/sheets.js` 的 `skillHint` 和 `src/skills/model.js` 的 `desc`、`eff`、`delay`、`fee`，再修改 `src/skills/view.js` 的 `paintSkills`。

- [ ] **升级收益**　并排显示当前效果、下一级效果与所需金币。检查进化分支、营地折扣、金币不足和满级状态。预览不扣费，升级后的数值与预览一致。
- [ ] **像素图标**　在 `styles/skills.css` 区分已装备、当前选中和可进化。用角标或文字辅助颜色，确保小屏图标和等级互不遮挡。
- [ ] **冷却反馈**　核对 `src/skills/cast.js` 和 `src/ui/hud.js`。区分详情中的冷却时长与战斗中的剩余时间，验证减冷却被动、进化和切换方案后的显示。
- [ ] **搭配操作**　替换前显示原技能与目标槽位，突出当前方案、施放顺序和自动触发条件。切换方案再切回，确认各方案配置独立，刷新后能恢复。
- [ ] **回归验收**　在 `tests/smoke.js` 补充升级、进化、替换、切方案和读档操作。运行 `npm test`，在两种竖屏尺寸下检查按钮、弹窗和滚动，再回到战斗确认实际施放。

## 后续优化建议（待排期）

| 顺序 | 页面 | 验收重点 |
| --- | --- | --- |
| 1 | 营地 | 强化前后收益、资源缺口、生产领取和商店价格清楚。核对购买扣款与刷新后的库存 |
| 2 | 世界地图 | 当前区域、解锁条件、首领掉落和待补领奖励容易找到。验证背包满后补领且不能重复领取 |
| 3 | 全局体验 | 统一弹窗返回、选中态、禁用提示与像素边框。检查小屏长文案、底部安全区及连续切页 |
| 4 | TapTap 真机回归 | 记录设备、系统与容器版本，检查首次加载、长时间跑动、切后台再恢复、离线收益结算与旧存档兼容 |

每完成一个页面，更新顶部功能提交、勾选已验收项目，并记录未解决的问题和下一项。涉及收益或战斗数值时另跑 `npm run pacing`，保留同种子结果用于对比。

## 命令

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 用 esbuild 将模块、样式与图片内嵌到单文件 |
| `npm run dev` | 监听 src、styles、assets，改动后重新构建。刷新游戏查看结果，Ctrl+C 结束 |
| `npm test` | 重新构建、运行收益与战斗文字单元测试，再用独立 Chromium 环境做竖屏回归测试 |
| `npm run format` | 统一 JS、HTML、CSS 和测试代码格式 |

若首次运行测试提示缺少 Chromium，执行 `npx playwright install chromium`。测试不读写玩家浏览器的存档。

## 去哪里改

| 路径 | 内容 |
| --- | --- |
| src/page.html、src/bootstrap.js | 页面骨架、初始化、存档字段补全、生命周期事件 |
| src/core | save.js 读取与默认值，persistence.js 保存与离线结算，session.js 临时状态，loop.js 时钟和调试快照 |
| src/combat | encounter.js 刷怪、伤害、首领，tick.js 时间推进，motion.js 和 impacts.js 动作、命中 |
| src/render | battle.js 分层绘制，scenery.js 跑动与场景，bosses.js 敌人，spells.js 技能，numbers.js 战斗文字 |
| src/character | panel.js 角色页，stats.js 属性，wardrobe.js 动作与武器，growth.js 盔甲、光效与试穿 |
| src/equipment | catalog.js 装备表，progression.js 强化门槛与名称，items.js 掉落，bag.js 背包，actions.js 分解等操作 |
| src/skills | catalog.js 技能名、冷却和职业名，model.js 数值与方案，cast.js 施放，view.js 配置界面 |
| src/camp、src/world | 营地生产和商店、地图推进、区域怪物与首领掉落 |
| src/ui | pages.js 切页，handlers.js 暴露模板用到的回调，dialog.js 弹窗，hud.js 战斗信息 |
| styles/main.css | 样式入口，按顺序导入各页样式与主题覆盖层 |
| assets | 原始 PNG、SVG。脚本使用 import，CSS 使用相对路径 url() |
| scripts/build.js、tests/smoke.js | 构建流水线和浏览器回归测试 |

## 维护约定

- 只修改源码。dist 每次构建都会更新，无需手动拼接脚本或替换图片编码。
- 模块间显式 import。新增模板 onclick 调用时，在 ui/handlers.js 登记入口，并在 tests/smoke.js 补操作测试。
- 长期存档使用 localStorage 的 forestV1。新字段要给旧存档补默认值。装备、技能和区域 ID 与存档绑定，新增条目应保留旧编号。
- 浏览器按来源管理 localStorage。直接双击两个不同路径的 HTML 时，浏览器可能隔离存档。保留旧文件并在原路径使用新版本，或在同一站点来源更新，可避免因更换路径而看不到原进度。
- 修改强化档位时，同时核对 equipment/progression.js、character/growth.js 的特效和预览文案。试穿仅改变渲染参数。
- 调试时可在控制台调用 `JSON.parse(render_game_to_text())` 检查快照，`advanceTime(1000)` 会推进实际游戏，建议在测试存档使用。

## 成长调优与复测

运行 `npm run pacing`，以三组固定随机种子各模拟三种策略，每局 30 分钟。测试使用原战斗逻辑、1 倍速、剑圣默认技能，跳过画面绘制。idle 只挂机不领取，active 开局和整分钟时在非首领战状态领收益、穿战力较高的装备并尽量使用金币强化，quick 在 active 基础上开局先使用两次快速挂机。首领可挑战时立即挑战，失败后等待 60 秒。模拟不消耗铁矿石、不加天赋、不购买技能或主动清包，结果只用于比较版本。

`src/core/balance.js` 管理强化费用、怪物血量、攻击倍率、击杀收益和扩容迁移。`src/core/yield.js` 管理升级经验与挂机收益。更新数值后同时检查 `npm test` 和成长测试。
