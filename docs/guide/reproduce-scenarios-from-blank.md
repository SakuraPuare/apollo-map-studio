---
title: 从空白复刻场景（全部场景集）
description: 从空白场景开始，用 ToolStrip 放置工具 + Inspector 表单 + 文档 Raw 编辑器，按配方复刻 assets/scenario_sets 中的 Apollo/OpenSCENARIO 场景，并导出核对；验证已升级为与原始 source JSON 的严格深比较（380/380 failures=0）。
---

# 从空白复刻场景（全部场景集）

> 本文说明如何不导入原始场景 JSON，而是从 **File → New Scenario** 的空白场景开始，用界面工具逐个放置主车、障碍物、红绿灯，填 Inspector、画轨迹，最后导出并核对。
> 场景语料位于 `assets/scenario_sets/<setId>/scenarios/<scenarioId>.json`：**20 个场景集 / 380 个场景文件**（21 个 classic、359 个 OpenSCENARIO）。
> 全部 380 个场景的逐场景操作步骤（第 1 步新建 → 第 7 步导出核对）见 [全部场景复刻索引](./retrace-scenarios/index.md)。
>
> ⚠️ **验证口径（2026-12-25 起）**：场景导出不再只比归一化语义，而是与**原始 source JSON** 做严格深比较（`diffScenarioJson`：对象 key 顺序/格式忽略、数组顺序严格、数值容差 `abs 1e-6 / rel 1e-12`），并要求 `semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` / `authoredModelDiffs` / `mergeDiffs` 全为 0。当前结果 **380/380 verified，failures=0**。操作手册见 [精确复刻与验证](./exact-retrace-and-verification.md)，完整结果见 [2026-12-25 全量精确复刻结果](../audits/2026-12-25-exact-retrace-results.md)。

## 1. 场景语料概况

| 统计项                  |                                                                                            数量 |
| ----------------------- | ----------------------------------------------------------------------------------------------: |
| 场景文件                |                                                                       380（全部可解析，0 失败） |
| 格式                    |                                                                   classic 21 / openscenario 359 |
| 障碍物                  |                        1,749（vehicle 498 / staticObstacle 1,158 / pedestrian 77 / bicycle 16） |
| 红绿灯                  |                                                                                             128 |
| 动态事件                |                                                                                             284 |
| 主车途经点              |                                                                                             367 |
| 带轨迹障碍物 / 轨迹顶点 |                                                                                     262 / 1,068 |
| 场景引用的地图          | 11 个有效目录 + 1 个拼写错误（`apollo_virutal_map` × 20 个场景，应映射到 `apollo_virtual_map`） |

场景世界坐标是**所引用地图投影下的 ENU 米**（例如 `Xh_2026_contest` 用 UTM 50N，`ParkingLot_V1.0` 用 Local ENU tmerc）。复刻时选对投影是关键，否则点出来的位置会整体偏移。

## 2. 生成场景配方

`scripts/build-scenario-recipes.mjs`（入口 `scripts/draw-recipes/extract-scenarios.ts`）用项目自己的 `parseScenario` 解析 380 个文件，并把每个场景转成可执行的 `ScenarioDrawRecipe`：

```bash
# 生成全部 380 个场景配方到 .tmp/draw-recipes/scenarios/（含 manifest.json）
node scripts/build-scenario-recipes.mjs

# 只生成某个场景集 / 某个场景
node scripts/build-scenario-recipes.mjs --only 6a803b6888402142a8986548
```

每个配方包含：

| 字段                 | 用途                                                                                                                            |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `format`             | `openscenario` / `classic`，决定 New Scenario 对话框选哪个格式                                                                  |
| `map` / `projection` | 声明的地图目录、对应地图配方投影（含 typo 修正）、投影来源                                                                      |
| `bounds`             | 所有场景点的经纬度包围盒（测试用 `map.fitBounds`，手动操作时据此缩放视野）                                                      |
| `meta`               | id / mapId / mapDir / type / tags / descriptionEn / authorName / simulatorTime 等                                               |
| `ego`                | `start` / `end` / `waypoints` / `startVelocity` / `startAcceleration` / `parkingPoint`（世界米 + 每个点的 `lonLat`）            |
| `obstacles[]`        | kind / category / name / apolloId / dimensions / position / initialSpeed / triggerType / triggerValue / trajectory[] / events[] |
| `trafficLights[]`    | signalId / location / initialColor / initialBlink / initialKeepTime / triggerType / triggerValue / stateGroup[]                 |
| `rawExtras`          | 归一化模型未覆盖、但仍需通过 Raw JSON 编辑器还原的字段                                                                          |

> **严格验证（当前口径）**：导出 JSON 与**原始 source JSON** 递归深比较（`diffScenarioJson`，key 顺序/格式忽略、数组顺序严格、数值 `abs 1e-6 / rel 1e-12`）。实现上先以原始 source JSON 为结构模板（按 recipe 对齐并裁剪实体/事件/红绿灯顺序），把 UI 编写的模型值合并回模板，并断言 UI 模型与源模型（`authoredModelDiffs`）、模板合并结果（`mergeDiffs`）都为 0；再经 Raw 编辑器应用补丁导出，最终断言 `semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` 全为 0（见 `tests/e2e/helpers/scenarioReplay.ts` 与 `tests/e2e/helpers/scenarioJsonDiff.ts`）。因此未建模字段（`rawExtras` 与 per-entity 原字段）都会被保留并纳入比较；不是只比归一化语义。

## 3. 通用操作步骤（手动照着点）

### 第 1 步：进入场景模式并新建空白场景

1. 打开空白工作区，点击顶部阶段切换 **2 Scene**（`data-testid="mode-scene"`）。
2. 菜单 `File → New Scenario`（`menuitem-newScenario`）打开 `new-scenario-dialog`。
3. 选择格式：OpenSCENARIO 选 `OpenSCENARIO`（默认），classic 选 `Apollo Classic`。
4. 点击 **Create**（`new-scenario-create`）。
5. 若弹出 **Choose Coordinate System**：点击 **Custom PROJ**，粘贴配方 `projection`，再点 **Use this projection**。
   - 场景模式没有已加载地图时，投影只影响渲染/点击坐标换算；必须与配方引用的地图投影一致。

### 第 2 步：对准场景范围

- 自动化：`window.__amsE2E.map.fitBounds(recipe.bounds, { padding: 60, animate: false, maxZoom: 19 })`。
- 手动：滚轮/拖拽缩放，让场景所有点（配方 `bounds`）落在画布内。

### 第 3 步：放置 Ego（主车）

`ScenarioEgoForm` 与场景工具共同编辑 `autoCarInfo` / 经典场景 `start/end`：

1. 点击工具条 **Set Ego Start**（`scene-tool-setEgoStart`），在画布上点击配方 `ego.start.lonLat` 对应位置；工具自动回到选择态并选中 Ego。
2. 点击 **Set Ego End**（`scene-tool-setEgoEnd`），点击 `ego.end.lonLat` 对应位置。
3. 对 `ego.waypoints` 每一项，点击 **Add Ego Waypoint**（`scene-tool-addWaypoint`）再点击对应位置。
4. 在 Inspector（`ScenarioEgoForm`）把数值精确化：
   - `Start` 区：`X` / `Y` / `Heading` / 可选 `Z`；
   - `End` 区：`X` / `Y` / `End heading` / 可选 `End Z`；
   - `Movement`：`Initial speed` / `Initial acceleration`；
   - `Parking`：如配方有 `parkingPoint`，点 **Add parking point** 后填 `Parking X/Y/Heading/Z`；
   - `Waypoints`：每条航点的 X/Y 数值也可在下方逐点编辑器修正。

### 第 4 步：放置障碍物（vehicle / pedestrian / bicycle / staticObstacle）

1. 选工具：`Place Vehicle`（`scene-tool-placeVehicle`）/ `Place Pedestrian` / `Place Bicycle` / `Place Static Obstacle`。
2. 在画布上点击配方 `obstacles[i].position.lonLat` 位置。工具放置一个默认障碍物后自动回到选择态并选中它。
3. 在 Inspector（`ScenarioObstacleForm`）填写：
   - **Identity**：`Name`、`Type`（vehicle/bicycle/pedestrian/staticObstacle/miscObject/unknown）、`Category`（如 `car` / `truck` / `pedestrian`）、`Apollo ID`；
   - **Position**：`X`、`Y`、`Heading`（点击得到的近似值改成配方精确值）；
   - **Dimensions**：`Length`、`Width`、`Height`；
   - **Movement**：`Initial speed`；如为动态障碍物可配置 `Trigger` / 触发值；
   - **Trajectory**（`trajectory.length > 0` 时）：在 `TrajectoryEditor` 点 **Add vertex** 逐点填 `X/Y`（以及配方带有的 `Heading` / `v` / `speed`）；也可用 `Draw Trajectory` 工具先粗画再在表单精修；
   - **Events**（`events.length > 0` 时）：在 `EventsEditor` 逐个添加事件，填触发条件（simulationTime / distance / relativeDistance、rule、value）、动作（speed / laneChange、targetSpeed / relativeTargetLane、dynamics 等）和可选的多动作/triggeringEntities。
4. 重复直到放置完 `recipe.obstacles.length` 个障碍物。Scenarios 面板的障碍物列表应显示 `name · kind` 与总数。

### 第 5 步：放置红绿灯

1. 选工具 **Place Traffic Light**（`scene-tool-placeTrafficLight`），点击 `trafficLights[i].location.lonLat`。
2. 在 Inspector（`ScenarioTrafficLightForm`）填写：
   - `Signal ID`（`signalId`）；
   - `X` / `Y` / `Z`；
   - 初始状态：`Color`（RED/GREEN/YELLOW）、`Initial blink`、`Initial keep time`、`Trigger` / 触发值；
   - `Timing scheme`：按配方 `stateGroup` 增删状态行（颜色 + `keepTime` + blink）。

### 第 6 步：补全元信息与未建模字段（Raw 编辑器）

归一化表单只覆盖常见字段；场景的 `meta`（`id` / `mapId` / `mapDir` / `tags` / `descriptionEn` / `authorName` / `simulatorTime`）与 `rawExtras` 通过 Scenarios 面板的文档编辑器完成：

1. 打开 Scenarios 侧栏，滚动到 **Properties**（`scenario-properties`）。
2. 点击右上角 **Raw**（`scenario.editor.mode.raw`）。
3. 在 `scenario-raw-editor` 文本框中把配方给出的 `meta` + `rawExtras` 合并进当前 `doc.raw`（保留已通过工具/表单放置的实体与动作），点击 **Apply**（`scenario-raw-apply`）。
4. 确认无 `scenario-raw-error`；文档概览显示正确的 `mapDir` / `mapId` / 描述等。

> 原则：几何与实体优先走 ToolStrip + Inspector（真实交互）；只有表单未建模的字段才用 Raw 编辑器打补丁。

### 第 7 步：导出并核对

1. 菜单 `File → Export Scenario`（`exportScenario`）；在 `window.prompt` 输入导出名（自动化测试用 `page.on('dialog')` 接受，默认名 `untitled-openscenario`）。
2. 下载 `<name>.json`；若当前地图有实体，还会同时导出地图。
3. 重新用 `File → Open Scenario` 打开导出文件，核对：
   - 场景概览（障碍物数 / 红绿灯数 / 诊断数）；
   - 与配方逐项比较归一化语义：ego start/end/waypoints/速度、每个障碍物 kind/name/apolloId/dims/position/速度/轨迹/事件、红绿灯 signalId/location/stateGroup、meta；位置容差 0.25 m；
   - 当前精确验证进一步要求导出 JSON 与原始 source JSON 递归深比较 0 diff（`abs 1e-6 / rel 1e-12`，见 §2 与 §5.5）。
4. 场景引用的地图状态：
   - 有效引用（11 个地图）与 typo `apollo_virutal_map` 的处理见 [地图能力审计](../audits/2026-12-25-new-assets-capability-audit.md)；
   - 仅当加载地图与声明匹配时 Scenarios 侧栏才显示 `match`；空白场景没有已加载地图时为 `not loaded`。

## 4. 具体场景复刻示例

> 以下示例由 `tests/e2e/reproduce-scenarios-from-blank.spec.ts` 真实驱动（New Scenario → 工具点击 → Inspector → Raw 元信息 → Export）；配方与导出文件保存在 `.tmp/draw-recipes/`。

### 示例 A：classic 场景（16 障碍物 + 1 红绿灯 + 3 km 范围）

- 文件：`assets/scenario_sets/665f4cd8d151dbe34bb51fc9/scenarios/643e932deebb29325678d3ca.json`
- 配方：`tests/e2e/fixtures/draw-recipes/scenarios/665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca.json`
- 格式：`classic`；声明地图 `modules/map/data/apollo_virutal_map`（拼写错误）→ 按 `apollo_virtual_map` 取投影 **UTM 49N**（`+proj=utm +zone=49 ...`）
- 规模：障碍物 16（pedestrian/vehicle/staticObstacle 等）、红绿灯 1、事件 0、轨迹顶点 15、主车航点 0

步骤：

1. **新建**：`Scene` 模式 → `File → New Scenario` → 选 **Apollo Classic** → Create → 投影弹窗选 **Custom PROJ**，粘贴 UTM 49N 字符串 → Use this projection。
2. **视野**：automation 用 `fitBounds(recipe.bounds)`；手动拖拽/缩放到约 751000, 2565800（UTM 49N）附近。
3. **Ego**：
   - `Set Ego Start` 点击 start 附近（配方 `ego.start.lonLat = (113.45210019, 23.18333837)`），在 Inspector `Start` 区填 `X=751007.5429`、`Y=2565930.8935`、`Heading=-2.0876849`；
   - `Set Ego End` 点击 end 附近（`113.45180821, 23.18169443`），填 `X=750980.7121`、`Y=2565748.2860`；
   - `Initial speed = 2`。
4. **16 个障碍物**：按配方顺序逐个放置（工具按 kind 选 `Place Vehicle` / `Place Pedestrian` / `Place Static Obstacle`），每次放置后在 `ScenarioObstacleForm` 填 `Name` / `Apollo ID` / `X` / `Y` / `Heading` / `Length` / `Width` / `Height` / `Initial speed`；再在 `TrajectoryEditor` 填配方轨迹顶点（如行人 `1286` 有 2 个顶点，速度 0.32；车辆 `4485` 有 9 个顶点）。
5. **红绿灯**：`Place Traffic Light` 点击配方位置，Inspector 填 `Signal ID=451089194`、`X/Y/Z`、`Color=RED`、`Trigger=TIME` / 对应 `triggerValue`、按配方 `stateGroup` 配两颗灯相位。
6. **Raw 元信息**：Properties → Raw，合并 `meta`（`id=643e932deebb29325678d3ca`、`mapId=6b6ce49f1809b513825ef23f`、`mapDir=modules/map/data/apollo_virutal_map`、`tags`、`descriptionEn=百度星火自动驾驶大赛`、`authorName=xiaoxinyu`、`simulatorTime=100`）和 `rawExtras`（`createTime` / `descriptionEnTokens` / `time` 等）→ Apply。
7. **导出核对**：`File → Export Scenario` → 接受导出名 → 重新解析导出 JSON；归一化语义与配方 0 差异，生成/保留的障碍物/红灯/轨迹/ego 全部一致；精确流水线还会经原始 JSON 模板合并，使最终导出与原始 source JSON 深比较 0 diff（见 §2 / §5.5）。
   - 该场景范围约 3 km，画布点击精度不足 0.25 m，自动化对每个放置点都用 Inspector 数值字段回填精确坐标（`placementErrors[].refined === true`）。

### 示例 B：简单 OpenSCENARIO（ParkingLot：ego 航点/停车点 + 3 障碍物）

- 文件：`assets/scenario_sets/66c44a85f35ff86b467afeb7/scenarios/66b0414b0e2266274500a221.json`
- 配方：`tests/e2e/fixtures/draw-recipes/scenarios/66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221.json`
- 格式：`openscenario`；引用 `ParkingLot_V1.0` → **Local ENU tmerc**（`+proj=tmerc +lat_0=0 +lon_0=0 ...`）
- 规模：障碍物 3（2 vehicle + 1 staticObstacle）、红绿灯 0、事件 0、轨迹顶点 3（每个障碍物 1 点）、主车航点 2、带停车点
- 关键坐标（配方）：
  - Ego start `(-22.14368, 19.52796, h=0.028294)`；end `(-9.81346, 14.78137)`；waypoints `[start, end]`；parkingPoint `(-9.97713, 14.72682)`；`Initial speed=3`、`Initial acceleration=2`；
  - 障碍物 `1127`（vehicle/car）`(-12.54264, 15.16977, h=1.55934)`，尺寸 6×2.4×1.5；
  - 障碍物 `3419`（staticObstacle）`(-10.18387, 10.97206, h=-3.13639)`，尺寸 5×2×2；
  - 障碍物 `3599`（vehicle/car）`(-7.57820, 15.39395, h=1.58831)`，尺寸 6×2.4×1.5。

步骤：

1. `Scene` → `File → New Scenario` → 选 **OpenSCENARIO** → Create → Custom PROJ 填 Local ENU tmerc 字符串。
2. Ego：`Set Ego Start` 点 start → `Set Ego End` 点 end → `Add Ego Waypoint` 两次分别点 start/end 附近（配方航点与起终点重合）→ Inspector 填精确 X/Y/Heading；`Movement` 填 `Initial speed=3`、`Initial acceleration=2`；`Parking` 点 **Add parking point** 后填 `Parking X=-9.97713`、`Y=14.72682`。
3. 障碍物：
   - `Place Vehicle` 点击 `(-12.54264, 15.16977)` 附近 → Inspector 填 `Name=1127`、`Apollo ID=1127`、`Type=vehicle`、`Category=car`、`X/Y/Heading`、`Length=6`、`Width=2.4`、`Height=1.5`；`TrajectoryEditor` 加 1 个顶点 = 当前位置。
   - `Place Static Obstacle` 点击 `(-10.18387, 10.97206)` → 填 `Name=3419`、`Apollo ID=3419`、`Type=staticObstacle`、尺寸 5×2×2、朝向 `-3.13639`，轨迹 1 点。
   - `Place Vehicle` 点击 `(-7.57820, 15.39395)` → 填 `Name=3599`、`Apollo ID=3599`、`Category=car`、尺寸 6×2.4×1.5、朝向 `1.58831`，轨迹 1 点。
4. Raw 元信息：`meta`（`id=66b0414b0e2266274500a221`、`mapId=66a8695fab7a80893fc6f993`、`mapDir=modules/map/data/ParkingLot_V1.0`、`descriptionEn=相邻车位有车，后有障碍物`、`authorName=apollo_2785043470`、`simulatorTime=300`、`tags`）与 `rawExtras`（`createTime`/`descriptionEnTokens`/`time`/`gradingConfigInfo`）→ Apply。
5. `File → Export Scenario`；Local ENU 视图 `maxZoom=19`，裸点击误差就 ≤ 0.25 m（该样例 `placementErrors` 最大误差 < 0.25 m），导出语义与配方 0 差异。

### 示例 C：复杂 OpenSCENARIO（san_mateo：轨迹 + 动态事件 + 4 红绿灯）

- 文件：`assets/scenario_sets/66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad0018901885.json`
- 配方：`tests/e2e/fixtures/draw-recipes/scenarios/66c44a177f5c5f42a774527a__66bf11487e05ad0018901885.json`
- 格式：`openscenario`；引用 `san_mateo` → **UTM 10N**
- 规模：障碍物 1（vehicle/car，2 个轨迹顶点，1 个动态事件）、红绿灯 4（TIME 触发，初始 RED，`keepTime=0`，单状态 GREEN）、主车航点 0
- 关键数据：
  - Ego start `(559691.9150, 4157430.7232, h=-2.3887062)`，end `(559598.4793, 4157345.1616)`，`Initial speed=8`；
  - 障碍物 `3937`：`X=559645.1781`、`Y=4157423.7543`、`h=-0.8617045`，尺寸 5.5×2.5×2，`Initial speed=7`，轨迹顶点 1 `(559645.1781, 4157423.7543, v=7)`、顶点 2 `(559683.8390, 4157379.5404, v=10)`；
  - 事件：trigger=`distance`、rule=`lessOrEqual`、value=0.5、distance position=`(559683.8390, 4157379.5404)`、relativeDistanceType=`euclidianDistance`、conditionEdge=`none`、triggeringEntitiesRule=`any`、triggeringEntityRefs=`[3937]`；action=speed、dynamicsShape=`linear`、dynamicsDimension=`distance`、dynamicsValue=0、targetSpeed=0；
  - 红绿灯 `1169` `(559654.8952, 4157374.6353, z=0)` trigger TIME 2；`1170` `(559643.3125, 4157387.3750)` trigger TIME 2；`1171` `(559639.4758, 4157391.5438)` trigger TIME 4；`1415` `(559654.5351, 4157374.8148)` trigger TIME 3；四个灯均 initialColor=RED、initialKeepTime=0、stateGroup=`[GREEN keepTime=0 blink=false]`。

步骤：

1. `Scene` → `File → New Scenario` → 选 **OpenSCENARIO** → Create → Custom PROJ 填 UTM 10N 字符串。
2. Ego：`Set Ego Start` / `Set Ego End`，Inspector 回填上述精确坐标/朝向/`Initial speed=8`。
3. 障碍物：`Place Vehicle` 点击 `3937` 位置附近 → Inspector 填 `Name=3937`、`Apollo ID=3937`、`Category=car`、尺寸 5.5×2.5×2、位置/朝向/`Initial speed=7`；`TrajectoryEditor` 添加 2 个顶点（含每个顶点的 `v` 字段）。
4. 事件：在 `EventsEditor` 添加 1 个事件 → 触发 `distance / lessOrEqual / 0.5`，填距离触发点坐标、`euclidianDistance`、`none`、`any`、触发实体 `3937` → 动作 `speed / linear / distance / 0 / targetSpeed=0`；名称 `dce65e19-4906-47cb-be27-f0a062d1fd2c`。
5. 4 个红绿灯：逐个 `Place Traffic Light` 点击位置 → Inspector 填 `Signal ID`、`X/Y/Z`、`Color=RED`、`Initial keep time=0`、`Trigger=TIME` + 对应 `triggerValue`（2/2/4/3）；`Timing scheme` 保留/添加一行 `GREEN keepTime=0`。
6. Raw 元信息：`meta`（`id=66bf11487e05ad0018901885`、`mapId=5bbc51fbb0c50c067225fedf`、`mapDir=modules/map/data/san_mateo`、`descriptionEn` 等）与 `rawExtras`（`descriptionEnTokens`、`number`、`time`、`detectDistance`、`gradingConfigInfo`）→ Apply。
7. `File → Export Scenario` → 重新解析导出 JSON；障碍物/轨迹/事件/4 个红绿灯/ego 与配方语义 0 差异。

> 以上三个样例对应 `tests/e2e/reproduce-scenarios-from-blank.spec.ts` 的三条 E2E 用例；导出 JSON 位于 `.tmp/draw-recipes/exported/scenarios/`，截图位于 `.tmp/draw-recipes/screenshots/scenarios/`。

## 5. 全部 380 个场景的复刻

### 5.1 生成全部配方

```bash
# 全部 380 个场景 → .tmp/draw-recipes/scenarios/ + manifest.json
node scripts/build-scenario-recipes.mjs

# 只生成某个场景集或某几个场景
node scripts/build-scenario-recipes.mjs --only 6a803b6888402142a8986548
```

代表性样例配方同时提交在 `tests/e2e/fixtures/draw-recipes/scenarios/`（示例 A/B/C）。

### 5.2 运行代表性 E2E

```bash
pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium
```

测试文件包含：

- 3 条代表性场景复刻用例（§4 示例 A/B/C）：从空白工作区 → `File → New Scenario` → 选格式/投影 → 工具点击放置 → Inspector 精确回填 → Raw 模板补丁 → `File → Export Scenario` → 解析导出 JSON；除归一化语义与 raw extras 外，还断言与原始 source JSON 的 `jsonDiffs` / `authoredModelDiffs` / `mergeDiffs` 全为 0；
- 1 条 opt-in 全量 sweep 用例：默认 `test.skip`，设置 `DRAW_ALL_SCENARIOS=1` 才运行。

### 5.3 全量 380 场景 sweep（分片长任务）

```bash
# 全部 380 个（单进程耗时很长，建议分片）
DRAW_ALL_SCENARIOS=1 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts \
  --project=chromium -g "corpus sweep"

# 分片：第 1 片 / 共 20 片（可 20 个 set 并行，每个分片独立端口/进程）
DRAW_ALL_SCENARIOS=1 DRAW_SCENARIO_SHARD=1/20 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts \
  --project=chromium -g "corpus sweep"

# 只跑指定场景（按 recipe name 子串过滤）
DRAW_ALL_SCENARIOS=1 DRAW_SCENARIO_ONLY=6a803b6888402142a8986548 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts \
  --project=chromium -g "corpus sweep"
```

> 并行注意：多个 Playwright 进程同时运行时要使用独立预览端口/外部 `PLAYWRIGHT_BASE_URL`（例如各自的静态服务器），不要共享同一个 `dist/` 构建输出。每个分片可设置 `DRAW_SCENARIO_SCREENSHOTS=1` 额外保存截图。

### 5.4 规模与耗时

- 380 个场景共 1,749 个障碍物、128 个红绿灯、284 个事件、367 个航点、1,068 个轨迹顶点；
- 每个障碍物需要：选工具 → 画布点击 → Inspector 回填字段（name/apolloId/kind/dimensions/position/heading/speed）→ 轨迹/事件编辑器（如有）；无实体的场景（44 个 0 障碍物）最快，16 障碍物 classic 样例最慢；
- 全量 sweep 的每条失败会记录 recipe name + semantic/raw diff 或异常栈；默认 CI 不跑全量，只跑 §5.2 三条代表用例。

## 5.5 实测结果（端到端）

命令：`PLAYWRIGHT_BASE_URL=http://127.0.0.1:4397 pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium --reporter=line --retries=0`

结果：**3 passed / 1 skipped（opt-in sweep）/ 0 failed**；首次整文件约 5.8 分钟，空闲复跑 3.1 分钟；三条用例的 `semanticDiffs` 与 `rawExtraDiffs` 均为 `[]`（位置/朝向容差 1e-3 m/rad，尺寸 1e-6）。下表为第一轮代表性用例耗时记录；当前 `authorScenarioFromRecipe` 还会断言 `jsonDiffs` / `authoredModelDiffs` / `mergeDiffs` 均为空（见 §2 与 §5.5 的严格验证）。

| 用例                                   | 总耗时 | 创建 |  Ego | 障碍物 | 红绿灯 | Raw 补丁 | 导出 |                      裸点击最大误差 |
| -------------------------------------- | -----: | ---: | ---: | -----: | -----: | -------: | ---: | ----------------------------------: |
| classic（16 障碍物 + 1 灯）            | 103.7s | 2.4s | 3.1s |  90.1s |   5.0s |     1.9s | 0.7s | 8.10 m（3 km 范围，Inspector 回填） |
| 简单 OSC（3 障碍物 + 2 航点 + 停车点） |  28.4s | 1.9s | 5.4s |  18.4s |      — |     1.8s | 0.7s |       0.156 m（≤ 0.25 m，无需回填） |
| 复杂 OSC（轨迹 + 事件 + 4 灯）         |  48.4s | 1.9s | 3.0s |  14.3s |  26.1s |     1.9s | 0.8s |           0.311 m（Inspector 回填） |

> 最新一次（2026-12-25 18:13–18:16，空闲机器、`.tmp/scenario-replay-dist`）三条用例整文件 **3 passed (3.1m)**，三条 `diffs=0 rawExtraDiffs=0`。

额外抽样 6 个边界场景（`DRAW_ALL_SCENARIOS=1 DRAW_SCENARIO_ONLY=...`）全部通过、0 语义差异：`unknow` 类别、classic 单顶点 TRACKED、灯 `NA + triggerValue 0`、laneChange 事件、relative-speed 事件等；单场景 19.6–60.7s。

**全量 380/380 结果（2026-12-25）**：

- 25 个分片（20 个场景集，`66c44a177f5c5f42a774527a` 拆 5 片、`66c44a85f35ff86b467afeb7` 拆 2 片）在独立副本中并行执行真实 UI 复刻，随后对失败项与遗漏集补跑；**380/380 场景全部导出 JSON**（`.tmp/draw-recipes/exported/scenarios/`）。
- 严格离线复检：`RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium` → **verified=380/380 failures=0**（1 passed, 2.5s）。每个场景导出与**原始 source JSON** 做递归深比较（key 顺序/格式忽略、数组顺序严格、数值容差 `abs 1e-6 / rel 1e-12`），同时 `semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` / `authoredModelDiffs` / `mergeDiffs` 全部为 0；**不再是**仅比较归一化语义。
- 全量精确复刻结果与录屏见 [2026-12-25 全量精确复刻结果](../audits/2026-12-25-exact-retrace-results.md)；第一轮只比归一化语义的过程记录见 [2026-12-25 全量重绘结果](../audits/2026-12-25-blank-retrace-results.md)。
- 复现命令：`node scripts/record-exact-videos.mjs --maps none --scenarios all --workers 10`（真实 UI 复刻 + 严格 diff + 录屏），或直接运行 `verify-retrace-exports.spec.ts` 对已有导出做离线复检。

修复与验证记录：

- 高并发下曾出现的失败全部归因于测试 harness 竞态而非场景语义：`downloadBlob` 1 s 后 revoke 而 E2E 读取过慢 → E2E mock 延迟 60 s 清理；大 JSON（24 障碍物场景）CodeMirror `locator.fill` 超时 → 改为剪贴板粘贴 + 表单回退；近距轨迹顶点被双击提前提交 → 650 ms 间隔 + Inspector `Add vertex` 补点。修复后失败场景全部通过。
- 之前发现的 4 灯换灯相位行残留问题已修复：`ScenarioInspectorContent` 现在按 `uid` 给障碍物/红绿灯表单加 `key`（`src/components/layout/WorkspaceLayout/lazyPanels.tsx`），切换实体时表单完整重挂载。
- 归一化模型之外的 per-entity 原始字段（OS `scenarioObject.describe`、classic `agent.startTime/description/nearCrosswalk` 等）由**原始 JSON 模板合并**保留，并纳入严格 `jsonDiffs` 比较（当前 0 diff），不是丢失。
- 已知表示差异已通过模板合并/规范化处理并在严格比较中验证为 0：5 个场景 / 8 盏灯 `triggerType=NA` 但带 `triggerValue=0`；1 个 classic 场景 `motiontype=TRACKED` 仅 1 个 trackedPoint；7 个障碍物源数据无 heading 键（放置工具默认写 0，源省略时删除该键）；空 OpenSCENARIO 默认 `startVelocity=0` 在源省略时删除。上述均不是未修复差异。

## 6. 限制

| 限制                         | 说明                                                                                                                                                                                                              |
| ---------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| classic vs OpenSCENARIO 差异 | 两种格式的 Ego/障碍物/红绿灯语义已统一到 `ScenarioDoc`；导出 JSON 保留格式；来源模板合并后按原始 source JSON 严格深比较                                                                                           |
| 轨迹顶点                     | 只能逐点数值编辑或画轨迹后编辑；不能直接拖第二个之后的控制点手柄；坐标经 Inspector 精确回填后可做到 0 diff                                                                                                        |
| 事件建模                     | 支持语料出现过的 speed / laneChange、simulationTime / distance / relativeDistance；AND/OR 多条件组、act/story 触发、event priority 等高级结构保留在原始 JSON 模板中（Raw 编辑器补丁路径），严格深比较确认不丢字段 |
| 未建模字段                   | 通过「原始 JSON 模板合并 + Raw JSON 编辑器」还原（`rawExtras` 与 per-entity 原始字段都保留）；不是纯表单路径，但最终导出与源 JSON 递归一致                                                                        |
| 投影                         | 场景引用的地图需按配方投影；`apollo_virutal_map` 为语料拼写错误，配方按 `apollo_virtual_map` 处理；无已加载地图时投影只影响渲染/点击坐标换算                                                                      |
| 精确坐标                     | 画布点击只能到像素精度；测试用 Inspector 数值字段回填并在 Raw 模板中合并，位置/数值容差内与源一致（深比较 `abs 1e-6 / rel 1e-12`）                                                                                |
| 导出地图                     | `Export Scenario` 在存在地图实体时会同时导出地图；纯场景复刻时可不依赖地图                                                                                                                                        |
| 严格验证                     | 必须同时满足 `semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` / `authoredModelDiffs` / `mergeDiffs` 全部为空；仅归一化语义为 0 不再视为通过                                                                        |

## 7. 相关文档

- [精确复刻与验证（操作手册，含 380/380 严格验证命令）](./exact-retrace-and-verification.md)
- [Toolbox 下采样与精确地图快照](./map-snapshot-and-downsampling.md)
- [2026-12-25 全量精确复刻结果（审计）](../audits/2026-12-25-exact-retrace-results.md)
- [操作录屏画廊](./retrace-gallery.md)
- [从空白手绘官方地图（0.25 m）](./draw-map-from-blank.md)
- [实战走查教程（地图 + 场景逐步骤）](./tutorial-concrete-walkthroughs.md)
- [全部场景复刻索引（380 个）](./retrace-scenarios/index.md)
- [操作录屏（每个操作一段视频）](./operation-videos.md)
- [场景与时间轴](../guide/menubar-and-toolstrip.md)
- [地图元素](./map-elements.md)
- [快捷键参考](./shortcuts.md)
- [导出概览](./export.md)
