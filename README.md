# 永夜远征 · 竖屏 H5

开发基线为第十四阶段。项目根目录是 `D:\放置挂机`。游戏发布文件是 `dist/index.html`，双击即可离线试玩。修改源码后，双击 `build.cmd` 重新生成游戏。构建使用临时文件，成功后才覆盖上一次的 HTML。

## 命令

在本目录使用 Node.js 22 与 npm。首次从源码压缩包恢复项目时执行 `npm ci`。本机项目已安装依赖。

| 命令 | 用途 |
| --- | --- |
| `npm run build` | 用 esbuild 将模块、样式与图片内嵌到单文件 |
| `npm run dev` | 监听 src、styles、assets，改动后重新构建。刷新游戏查看结果，Ctrl+C 结束 |
| `npm test` | 重新构建并使用独立的 Chromium 临时环境做竖屏回归测试 |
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
