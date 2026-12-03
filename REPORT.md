# Copper Canyon — 交接报告

状态：**源码与模拟测试已完成，浏览器验收被执行环境阻塞；尚不具备提交条件。**

截至 2026-12-03 01:47 UTC，未创建 GitHub 仓库、未 push、未提交参赛。目标时间为 07:00 UTC（北京时间 15:00）；当前阻塞原因不是时间不足。

## 游戏与操作

原创俯视赛车《Copper Canyon / 铜峡回路》，零运行依赖、纯 Canvas、静态 ES Modules。固定的折钩赛道有长直道、东侧急弯和双 S，包含沥青、交替路肩、沙地减速、刹车距离牌、黑白格终点线与青色加速带。玩家与五名有不同速度性格的 AI 进行三圈比赛；AI 使用同一套车辆物理，有轻微追赶补偿。

方向键 / WASD 驾驶，下 / S 刹车，Space 手刹漂移，P 暂停，R 重新发车，M 静音。标题屏与结算屏有鼠标按钮。发车为六秒的 3–2–1 灯序。HUD 显示圈数、速度、名次、总时间、当前圈、最快圈、加速带能量、小地图、六车排名；右下提供实时放大的弯心摄像窗。漂移产生双胎痕和烟雾，刮墙或车接触产生火花，沙地产生尘土，高速有速度线和微小镜头跟随缩放。

## 文件清单

| 文件 | 职责 |
| --- | --- |
| `game/index.html` | 全屏 Canvas、标题、内联样式、本地模块入口 |
| `game/src/config.js` | 调色板、物理常量、六车参数、确定性随机数 |
| `game/src/track.js` | 原创中心线、曲线采样、投影、弯度与加速带 |
| `game/src/car.js` | 油门刹车转向、速度与抓地、漂移、路外惩罚、车碰撞 |
| `game/src/ai.js` | 弯前减速、预瞄转向、性格速度、追赶补偿 |
| `game/src/world.js` | 发车、真实圈数、名次、计时、完赛、粒子与胎痕 |
| `game/src/render.js` | 缓存赛道、峡谷景观、车辆、反馈效果、HUD、各状态屏 |
| `game/src/input.js` | 键盘与鼠标输入、失焦清理 |
| `game/src/audio.js` | 用户交互解锁的轻量 WebAudio 引擎声 |
| `game/src/shots.js` | 固定步长自动驾驶推进四个截图场景 |
| `game/src/main.js` | 固定步长循环、状态操作、QA 文本与时钟接口 |
| `game/src/core/PixelRenderer.js` | 像素矩阵绘制 |
| `game/src/sprites/{palette,cars,tiles}.js` | 六种车辆轮廓、共享色板、三种沙地纹理与仙人掌 |
| `tests/*.test.js` | 比赛、输入与确定性场景测试 |
| `scripts/browser-qa.mjs` | 无 npm 依赖的 Chrome DevTools 原生键盘试玩与截图 |
| `scripts/verify.mjs` | 全部 JS 检查、测试、浏览器、截图 caps 与 dossier 双构建 |
| `shots.json` | 四个固定 seed 的截图 URL |
| `main.ts` / `serve.ts` / `vendor/makefun-game.ts` / `LICENSE` | 原样保留的 kit 基础设施 |

## 验证结果

1. **JS 语法：通过。** `find game -name '*.js' -exec node --check {} \;` 无错误。
2. **模拟与输入处理：通过。** `npm test` 共五项：六车发车前静止；油门/刹车/路外减速；真实自动驾驶完整三圈；四截图状态确定性；数字键盘事件经 Input 处理完整三圈。
   - 连续转向自动驾驶：1/6，总时间 46.6833 s，最快圈 15.0500 s，三个有效圈，五名 AI 均完赛，无模拟异常。
   - 数字键盘事件处理（非浏览器原生事件）：1/6，总时间 45.2833 s，最快圈 14.6833 s，三个有效圈，五名 AI 均完赛。Space 状态和失焦清键也通过。
3. **真实浏览器、零 JS 异常、零外部请求：未完成。** `node serve.ts` 实际失败：`listen EPERM: operation not permitted 127.0.0.1:8080`。Chromium 使用可写 `/tmp` profile 后仍退出 133：`crashpad ... setsockopt: Operation not permitted (1)`。没有将模拟测试冒称浏览器验收。
4. **原生键盘完整圈数 / 结算验证：待浏览器环境。** `scripts/browser-qa.mjs` 已写好：鼠标开局、P 暂停、原生方向键动态驾驶三圈、AI 完赛、R 重开、截四图，并收集浏览器异常和请求。
5. **截图尺寸与大小：未完成。** `screenshots/` 当前为空，没有使用 starter 截图，没有伪造或合成截图。
6. **dossier 双构建：被截图缺失阻塞。** 已实际运行 `MAKEFUN_OUTPUT_DIR=out node main.ts`，原版构建器正确拒绝空截图目录：`buildDossier: screenshots/ holds no image`。尚未产生合格 dossier，不能声明字节一致。
7. **基础设施一致性：通过。** 四个指定文件分别用 `cmp` 与 starter 比较，全部相同。游戏目录约 96 KiB，远低于 48 MiB cap；无引擎或资源下载。
8. **视觉验收：待完成。** 未取得真实浏览器截图，不能对配色、遮挡、六车可辨性或缩小后的可读性声称已通过。已实现设计项包括分离的边缘 HUD、像素车身、峡谷地形、路肩、实时细节摄像窗与反馈粒子。

## 截图场景

| 计划文件 | URL | 真实规则推进状态（已由模拟测试验证） |
| --- | --- | --- |
| `screenshots/1-start.jpg` | `?shot=start&seed=1` | 从全新比赛推进五秒，最后一秒红灯，六车静止发车格 |
| `screenshots/2-race.jpg` | `?shot=race&seed=1` | 推进 25 秒（含发车），第 2 圈东侧急弯，车阵进度跨度约 149 单位 |
| `screenshots/3-drift.jpg` | `?shot=drift&seed=1` | 自动驶至双 S，手刹 27 步，14 段胎痕、34 个粒子、真实漂移状态 |
| `screenshots/4-finish.jpg` | `?shot=finish&seed=1` | 自动驾驶至三圈冲线，1st / 6，46.68 秒，结算态 |

取得可运行 localhost + Chromium 的执行环境后，在此目录运行：

```sh
node scripts/verify.mjs
```

此命令会生成四张 1280×720 JPEG（逐张断言 ≤262144 bytes）、`artifacts/browser-results.json`、`artifacts/handoff-results.json` 和 `out/dossier.json`。仍须逐张目视检查后，按实测结果修游戏并重拍，更新本报告后提交本地 commit。

## 本地 Git

指定 `.git/` 是当前环境的只读挂载；普通 `git init` 失败，故本地元数据放在同目录的 `.git-local/`，该目录已忽略，不进入源码仓库。可使用：

```sh
git --git-dir=.git-local --work-tree=. status
git --git-dir=.git-local --work-tree=. log --oneline
git --git-dir=.git-local --work-tree=. add .
git --git-dir=.git-local --work-tree=. commit -m 'Validate browser screenshots and reproducible dossier'
```

已增量提交模拟与像素车辆、场景渲染与 UI，后续交接工具与本报告单独提交。父代理可用 `git --git-dir=.git-local bundle create /tmp/copper-canyon.bundle --all` 迁移历史到正常可写的 `.git` 工作区；当前不尝试修改只读挂载。

## 已知不足与提交前事项

- 环境阻塞真实浏览器验收、四张截图和 dossier，**当前构建禁止提交**。
- 仅一条完整原创赛道、固定玩家车辆；没有选车、第二赛道、移动触控或持久化成绩。按任务优先级取舍。
- 引擎声为简单振荡器；没有音乐。视觉反馈不依赖音效。
- AI 三圈可完赛；持续比赛中的平衡仍需真人驾驶和视觉复核。
- GitHub 仓库与 make.fun README 动态徽章 / About 留给父代理按实际仓库信息处理，没有使用假的仓库路径或代提交。
- 用户要求基础设施原样保留，故 `main.ts` 完全未改；父代理提交前应将原始 kit 文件豁免与 entrypoint 作者行规则一并交由官方 transcript check 验证。
