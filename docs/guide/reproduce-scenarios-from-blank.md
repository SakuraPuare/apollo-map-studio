---
title: 从空白复刻场景（全部场景集）
description: '从空白场景开始，用场景工具 + Inspector 表单 + ScenarioPropertiesEditor 表单树按配方复刻 assets/scenario_sets 中的 Apollo/OpenSCENARIO 场景，导出并与原始 source JSON 严格深比较。'
---

# 从空白复刻场景（全部场景集）

本文说明如何不导入原始场景 JSON，而是从 **File → New Scenario** 的空白场景开始，用界面工具逐个放置主车、障碍物、红绿灯，填写 Inspector，再通过 `ScenarioPropertiesEditor` 表单树补全元信息与未建模字段，最后导出并验证。

场景语料位于 `assets/scenario_sets/<setId>/scenarios/<scenarioId>.json`：**20 个场景集 / 380 个场景文件**（21 个 classic、359 个 OpenSCENARIO）。逐场景操作索引见 [全部场景复刻索引](./retrace-scenarios/index.md)；完整流水线与命令见 [精确复刻与验证](./exact-retrace-and-verification.md)。

## 1. 场景语料概况

| 统计项                  | 数量                                                                                          |
| ----------------------- | --------------------------------------------------------------------------------------------- |
| 场景文件                | 380（全部可解析）                                                                             |
| 格式                    | classic 21 / openscenario 359                                                                 |
| 障碍物                  | 1,749（vehicle 498 / staticObstacle 1,158 / pedestrian 77 / bicycle 16）                      |
| 红绿灯                  | 128                                                                                           |
| 动态事件                | 284                                                                                           |
| 主车途经点              | 367                                                                                           |
| 带轨迹障碍物 / 轨迹顶点 | 262 / 1,068                                                                                   |
| 场景引用的地图          | 11 个有效目录 + 1 个拼写错误（`apollo_virutal_map` × 20 个场景，映射到 `apollo_virtual_map`） |

场景世界坐标是**所引用地图投影下的 ENU 米**（例如 `Xh_2026_contest` 用 UTM 50N，`ParkingLot_V1.0` 用 Local ENU tmerc）。复刻时选对投影是关键，否则点击位置会整体偏移。

## 2. 生成场景配方

`scripts/build-scenario-recipes.mjs`（入口 `scripts/draw-recipes/extract-scenarios.ts`）使用项目的 `parseScenario` 解析 380 个文件，并把每个场景转成可执行的 `ScenarioDrawRecipe`：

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
| `map` / `projection` | 声明的地图目录、对应地图投影（含 typo 修正）、投影来源                                                                          |
| `bounds`             | 所有场景点的经纬度包围盒（用于 `fitBounds`；手动操作时据此缩放视野）                                                            |
| `meta`               | id / mapId / mapDir / type / tags / descriptionEn / authorName / simulatorTime 等                                               |
| `ego`                | `start` / `end` / `waypoints` / `startVelocity` / `startAcceleration` / `parkingPoint`（世界米 + 每个点的 `lonLat`）            |
| `obstacles[]`        | kind / category / name / apolloId / dimensions / position / initialSpeed / triggerType / triggerValue / trajectory[] / events[] |
| `trafficLights[]`    | signalId / location / initialColor / initialBlink / initialKeepTime / triggerType / triggerValue / stateGroup[]                 |
| `rawExtras`          | 归一化模型未覆盖的顶层与 `scenario` 级字段，通过 `ScenarioPropertiesEditor` 表单树与逐字段 JSON 编辑器还原                      |
| `source`             | 原始 source JSON 的路径、集合与文件信息                                                                                         |

## 3. 验证口径

导出场景与**原始 source JSON** 递归深比较（`tests/e2e/helpers/scenarioJsonDiff.ts`）：

- key 顺序与格式忽略；
- 数组顺序严格；
- 数值容差 `abs 1e-6 / rel 1e-12`；
- 同时检查归一化语义（`diffScenarioSemantics`）、raw extras（`diffScenarioRawExtras`）与 UI 编写模型（`authoredModelDiffs`）。

要求 `jsonDiffs`、`semanticDiffs`、`rawExtraDiffs`、`authoredModelDiffs` 全部为空。仅归一化语义一致不视为通过。报告另含 `formOps`、`placementErrors` 与各阶段耗时。

## 4. 通用操作步骤

### 第 1 步：进入场景模式并新建空白场景

1. 打开空白工作区，点击顶部阶段切换 **2 Scene**（`data-testid="mode-scene"`）。
2. 菜单 `File → New Scenario`（`menuitem-newScenario`）打开 `new-scenario-dialog`。
3. 选择格式：OpenSCENARIO 选 `OpenSCENARIO`（默认），classic 选 `Apollo Classic`。
4. 点击 **Create**（`new-scenario-create`）。
5. 若弹出 **Choose Coordinate System**：点击 **Custom PROJ**，粘贴配方 `projection`，再点 **Use this projection**。

### 第 2 步：对准场景范围

- 自动化：`window.__amsE2E.map.fitBounds(recipe.bounds, { padding: 60, animate: false, maxZoom: 19 })`。
- 手动：滚轮/拖拽缩放，让配方 `bounds` 覆盖场景全部点。
- 录制模式下先通过 View 菜单折叠左侧栏（`prepareRecordingView`），相机在后续绘制中跟随当前实体。

### 第 3 步：放置 Ego

`ScenarioEgoForm` 与场景工具共同编辑 `autoCarInfo` / 经典场景 `start/end`：

1. 点击 **Set Ego Start**（`scene-tool-setEgoStart`），在画布点击 `ego.start.lonLat` 对应位置；工具自动回到选择态并选中 Ego。
2. 点击 **Set Ego End**（`scene-tool-setEgoEnd`），点击 `ego.end.lonLat` 对应位置。
3. 对 `ego.waypoints` 每一项，点击 **Add Ego Waypoint**（`scene-tool-addWaypoint`）再点击对应位置。
4. 在 Inspector 把数值精确化：

   - `Start`：`X` / `Y` / `Heading` / 可选 `Z`；
   - `End`：`X` / `Y` / `End heading` / 可选 `End Z`；
   - `Movement`：`Initial speed` / `Initial acceleration`；
   - `Parking`：如配方有 `parkingPoint`，点 **Add parking point** 后填 `Parking X/Y/Heading/Z`；
   - `Waypoints`：逐点编辑器修正 X/Y。

### 第 4 步：放置障碍物

1. 选择工具：`Place Vehicle`（`scene-tool-placeVehicle`）/ `Place Pedestrian` / `Place Bicycle` / `Place Static Obstacle`。
2. 在画布点击 `obstacles[i].position.lonLat` 位置；工具放置一个默认障碍物后回到选择态并选中它。
3. 在 `ScenarioObstacleForm` 填写：

   - **Identity**：`Name`、`Type`（vehicle / bicycle / pedestrian / staticObstacle / miscObject / unknown）、`Category`、`Apollo ID`；
   - **Position**：`X`、`Y`、`Heading`（用配方精确值替换点击近似值）；
   - **Dimensions**：`Length`、`Width`、`Height`；
   - **Movement**：`Initial speed`；动态障碍可配置 `Trigger` / 触发值；
   - **Trajectory**（`trajectory.length > 0` 时）：在 `TrajectoryEditor` 点 **Add vertex** 逐点填 `X/Y`（以及配方的 `Heading` / `v` / `speed`）；也可用 `Draw Trajectory` 工具先粗画再精修；
   - **Events**（`events.length > 0` 时）：在 `EventsEditor` 添加事件，填写触发条件（simulationTime / distance / relativeDistance、rule、value）、动作（speed / laneChange、targetSpeed / relativeTargetLane、dynamics 等）与可选的多动作 / triggeringEntities。

4. 重复直到放置完 `recipe.obstacles.length` 个障碍物；Scenarios 面板列表显示 `name · kind` 与总数。

### 第 5 步：放置红绿灯

1. 选工具 **Place Traffic Light**（`scene-tool-placeTrafficLight`），点击 `trafficLights[i].location.lonLat`。
2. 在 `ScenarioTrafficLightForm` 填写：

   - `Signal ID`（`signalId`）；
   - `X` / `Y` / `Z`；
   - 初始状态：`Color`（RED / GREEN / YELLOW）、`Initial blink`、`Initial keep time`、`Trigger` / 触发值；
   - `Timing scheme`：按配方 `stateGroup` 增删状态行（颜色 + `keepTime` + blink）。

### 第 6 步：用表单树补全元信息与未建模字段

实体/事件/灯编辑完成后，打开 Scenarios 侧栏的 **Properties**（`scenario-properties`），切到 **Form**（`scenario-properties-form`），点击 **Expand all**：

1. `ScenarioPropertiesEditor` 按场景 schema 渲染全部字段（metadata、storyboard、grading、扩展块等）。
2. 扩展块（`intelligentObstacleConfig`、`realisticPerceptionConfig`、`dynamicTrafficFlowConfig`）与 `gradingConfigInfo` 由专用 section 表单编辑（含 `deselectDefaultMetric`、`checkpoint` 等专用控件）。
3. 普通字段通过输入框 / 下拉 / 复选框 / 数组增删控件编辑。
4. **schema `any` 字段与 schema 之外的未知字段**：未知键在父对象底部的受控表单（`scenario-unknown-form-<path>`）经 `scenario-unknown-key-<path>` 输入并点击 `scenario-unknown-add-<path>` 添加。键名会 trim；空键、与 schema 已知字段或文档已有键冲突的键、以及保留的原型键（`__proto__`、`constructor`、`prototype`、`toString`、`hasOwnProperty` 等 `Object.prototype` 成员）会被拒绝，不会添加字段。添加后该字段（以及 schema `any` 字段）渲染为逐字段 JSON 编辑器（`ScenarioAnyEditor`，`data-testid="scenario-any-<pathKey>"`），填入该字段的 JSON 值；逐字段 JSON 不用于整份场景文档。
5. 自动化由 `reconcileScenarioViaForm` 循环比较当前文档与目标 `expectedRaw`，逐步执行 setLeaf / setOneOfVariant / addField / deleteField / addArrayItem / removeArrayItem，直到深相等；错误恢复使用 `patchScenarioViaForm`。

> 原则：几何与实体走 ToolStrip + Inspector；元信息、raw extras 与扩展块走表单树；未知字段通过受控未知字段表单添加；仅 schema `any` 字段与 schema 外部未知字段使用逐字段 JSON 编辑器，不通过整份 Raw JSON 文本编辑编写场景。

### 第 7 步：导出并核对

1. 菜单 `File → Export Scenario`（`exportScenario`）；在 `window.prompt` 输入导出名（默认 `untitled-openscenario`；自动化通过 `page.on('dialog')` 接受）。
2. 下载 `<name>.json`；若当前地图有实体，还会同时导出地图。
3. 重新用 `File → Open Scenario` 打开导出文件，核对场景概览（障碍物数 / 红绿灯数 / 诊断数）。
4. 运行离线严格复检：

```bash
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium
```

`verify-retrace-exports` 对每个 manifest 场景检查导出存在、JSON 合法、原始 source JSON 可读，并计算 `diffScenarioSemantics`、`diffScenarioRawExtras`、`diffScenarioJson`；任一非空即失败。

5. 场景引用的地图状态：
   - 有效引用（11 个地图）与 typo `apollo_virutal_map` 的处理见 [地图能力审计](../audits/2026-12-25-new-assets-capability-audit.md)；
   - 仅当加载地图与声明匹配时 Scenarios 侧栏才显示 `match`；空白场景没有已加载地图时为 `not loaded`。

## 5. 具体场景复刻示例

代表性用例由 `tests/e2e/reproduce-scenarios-from-blank.spec.ts` 真实驱动（New Scenario → 工具点击 → Inspector → 表单树补全 → Export）；配方与导出文件保存在 `.tmp/draw-recipes/`。

### 示例 A：classic 场景（16 障碍物 + 1 红绿灯 + 3 km 范围）

- 文件：`assets/scenario_sets/665f4cd8d151dbe34bb51fc9/scenarios/643e932deebb29325678d3ca.json`
- 配方：`tests/e2e/fixtures/draw-recipes/scenarios/665f4cd8d151dbe34bb51fc9__643e932deebb29325678d3ca.json`
- 格式：`classic`；声明地图 `modules/map/data/apollo_virutal_map`（拼写错误）→ 按 `apollo_virtual_map` 取投影 **UTM 49N**（`+proj=utm +zone=49 ...`）
- 规模：障碍物 16（pedestrian / vehicle / staticObstacle 等）、红绿灯 1、事件 0、轨迹顶点 15、主车航点 0

步骤：

1. **新建**：`Scene` 模式 → `File → New Scenario` → 选 **Apollo Classic** → Create → 投影弹窗选 **Custom PROJ**，粘贴 UTM 49N 字符串 → Use this projection。
2. **视野**：缩放到约 `(751000, 2565800)`（UTM 49N）附近。
3. **Ego**：`Set Ego Start` 点击 start 附近（配方 `ego.start.lonLat = (113.45210019, 23.18333837)`），Inspector 填 `X=751007.5429`、`Y=2565930.8935`、`Heading=-2.0876849`；`Set Ego End` 点击 end 附近（`113.45180821, 23.18169443`），填 `X=750980.7121`、`Y=2565748.2860`；`Initial speed = 2`。
4. **16 个障碍物**：按配方顺序逐个放置（工具按 kind 选 `Place Vehicle` / `Place Pedestrian` / `Place Static Obstacle`），每次放置后在 `ScenarioObstacleForm` 填 `Name` / `Apollo ID` / `X` / `Y` / `Heading` / `Length` / `Width` / `Height` / `Initial speed`；再在 `TrajectoryEditor` 填配方轨迹顶点（如行人 `1286` 有 2 个顶点、速度 0.32；车辆 `4485` 有 9 个顶点）。
5. **红绿灯**：`Place Traffic Light` 点击配方位置，Inspector 填 `Signal ID=451089194`、`X/Y/Z`、`Color=RED`、`Trigger=TIME` / 对应 `triggerValue`，按配方 `stateGroup` 配两颗灯相位。
6. **表单树补全**：Properties → Form，补全 `meta`（`id=643e932deebb29325678d3ca`、`mapId=6b6ce49f1809b513825ef23f`、`mapDir=modules/map/data/apollo_virutal_map`、`tags`、`descriptionEn=百度星火自动驾驶大赛`、`authorName=xiaoxinyu`、`simulatorTime=100`）与 `rawExtras`（`createTime` / `descriptionEnTokens` / `time` 等）；无 heading 的源字段由表单树删除或由规范化处理。
7. **导出核对**：`File → Export Scenario` → 接受导出名 → 严格复检；归一化语义、raw extras 与 source JSON 深比较全部为空。该场景范围约 3 km，画布点击精度不足 0.25 m，自动化对每个放置点都用 Inspector 数值字段回填精确坐标（`placementErrors[].refined === true`）。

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
2. Ego：`Set Ego Start` 点 start → `Set Ego End` 点 end → `Add Ego Waypoint` 两次分别点 start/end 附近 → Inspector 填精确 X/Y/Heading；`Movement` 填 `Initial speed=3`、`Initial acceleration=2`；`Parking` 点 **Add parking point** 后填 `Parking X=-9.97713`、`Y=14.72682`。
3. 障碍物：
   - `Place Vehicle` 点击 `(-12.54264, 15.16977)` 附近 → Inspector 填 `Name=1127`、`Apollo ID=1127`、`Type=vehicle`、`Category=car`、`X/Y/Heading`、`Length=6`、`Width=2.4`、`Height=1.5`；`TrajectoryEditor` 加 1 个顶点 = 当前位置。
   - `Place Static Obstacle` 点击 `(-10.18387, 10.97206)` → 填 `Name=3419`、`Apollo ID=3419`、`Type=staticObstacle`、尺寸 5×2×2、朝向 `-3.13639`，轨迹 1 点。
   - `Place Vehicle` 点击 `(-7.57820, 15.39395)` → 填 `Name=3599`、`Apollo ID=3599`、`Category=car`、尺寸 6×2.4×1.5、朝向 `1.58831`，轨迹 1 点。
4. 表单树补全：`meta`（`id=66b0414b0e2266274500a221`、`mapId=66a8695fab7a80893fc6f993`、`mapDir=modules/map/data/ParkingLot_V1.0`、`descriptionEn=相邻车位有车，后有障碍物`、`authorName=apollo_2785043470`、`simulatorTime=300`、`tags`）与 `rawExtras`（`createTime` / `descriptionEnTokens` / `time` / `gradingConfigInfo`）。
5. `File → Export Scenario`；Local ENU 视图 `maxZoom=19`，裸点击误差 ≤ 0.25 m，导出语义与 source JSON 0 差异。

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
6. 表单树补全：`meta`（`id=66bf11487e05ad0018901885`、`mapId=5bbc51fbb0c50c067225fedf`、`mapDir=modules/map/data/san_mateo`、`descriptionEn` 等）与 `rawExtras`（`descriptionEnTokens`、`number`、`time`、`detectDistance`、`gradingConfigInfo`）。
7. `File → Export Scenario` → 严格复检；障碍物/轨迹/事件/4 个红绿灯/ego 与配方语义 0 差异。

> 以上三个样例对应 `tests/e2e/reproduce-scenarios-from-blank.spec.ts` 的三条 E2E 用例；导出 JSON 位于 `.tmp/draw-recipes/exported/scenarios/`，截图位于 `.tmp/draw-recipes/screenshots/scenarios/`。

## 6. 全部 380 个场景的复刻

### 6.1 生成全部配方

```bash
node scripts/build-scenario-recipes.mjs
node scripts/build-scenario-recipes.mjs --only 6a803b6888402142a8986548
```

代表性样例配方同时提交在 `tests/e2e/fixtures/draw-recipes/scenarios/`。

### 6.2 运行代表性 E2E

```bash
pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts --project=chromium
```

测试文件包含：

- 3 条代表性场景复刻用例（§5 示例 A/B/C）：从空白工作区 → `File → New Scenario` → 选格式/投影 → 工具点击放置 → Inspector 精确回填 → 表单树补全 → `File → Export Scenario` → 解析导出 JSON，断言 `semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` / `authoredModelDiffs` 全为空；
- 1 条 opt-in 全量 sweep 用例：默认 `test.skip`，设置 `DRAW_ALL_SCENARIOS=1` 才运行。

### 6.3 全量 380 场景 sweep

```bash
# 全部 380 个（单进程耗时较长，建议分片）
DRAW_ALL_SCENARIOS=1 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts \
  --project=chromium -g "corpus sweep"

# 分片：第 1 片 / 共 20 片
DRAW_ALL_SCENARIOS=1 DRAW_SCENARIO_SHARD=1/20 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts \
  --project=chromium -g "corpus sweep"

# 只跑指定场景（按 recipe name 子串过滤）
DRAW_ALL_SCENARIOS=1 DRAW_SCENARIO_ONLY=6a803b6888402142a8986548 \
  pnpm exec playwright test tests/e2e/reproduce-scenarios-from-blank.spec.ts \
  --project=chromium -g "corpus sweep"
```

并行注意：多个 Playwright 进程同时运行时使用独立预览端口/进程或独立 `PLAYWRIGHT_BASE_URL`，不要共享同一个 `dist/` 构建输出；导出路径建议按分片隔离，或使用 `DRAW_SCENARIO_RESUME=1` 断点续跑（跳过已存在导出）。`DRAW_SCENARIO_SCREENSHOTS=1` 额外保存截图。

### 6.4 规模与耗时

- 380 个场景共 1,749 个障碍物、128 个红绿灯、284 个事件、367 个航点、1,068 个轨迹顶点；
- 每个障碍物需要：选工具 → 画布点击 → Inspector 回填字段 → 轨迹/事件编辑器（如有）；无实体的场景（44 个 0 障碍物）最快，16 障碍物 classic 样例最慢；
- 全量 sweep 的每条失败记录 recipe name + semantic/raw/json diff 或异常栈；默认 CI 不跑全量，只跑 §6.2 三条代表用例。

### 6.5 离线复检导出

```bash
RETRACE_EXPORT_DIR=.tmp/draw-recipes/exported/scenarios \
PLAYWRIGHT_BASE_URL=http://127.0.0.1:4460 \
  pnpm exec playwright test tests/e2e/verify-retrace-exports.spec.ts --project=chromium
```

- 读取 `manifest.json` 全部场景，逐个检查导出文件存在、JSON 合法、`loadScenarioSourceRaw(recipe)` 可读；
- 计算 `diffScenarioSemantics`、`diffScenarioRawExtras`、`diffScenarioJson(sourceRaw, parsed)`；任一非空即记为 failure；
- 日志 `[verify-exports] dir=... verified=380/380 failures=0`；断言 `failures=[]` 且 `verified === manifest.length`；
- 导出目录不存在时整组 skip。

## 7. 限制

| 限制                         | 说明                                                                                                                                                                                                                                                                        |
| ---------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| classic vs OpenSCENARIO 差异 | 两种格式的 Ego/障碍物/红绿灯语义统一到 `ScenarioDoc`；导出 JSON 保留格式；验证与原始 source JSON 严格深比较                                                                                                                                                                 |
| 轨迹顶点                     | 可逐点数值编辑或画轨迹后编辑；坐标经 Inspector 精确回填后可做到 0 diff                                                                                                                                                                                                      |
| 事件建模                     | 支持语料出现过的 speed / laneChange、simulationTime / distance / relativeDistance；AND/OR 多条件组、act/story 触发、event priority 等高级结构由 `ScenarioPropertiesEditor` 表单树与逐字段 JSON 编辑器还原，严格深比较确认不丢字段                                           |
| 未建模字段                   | `rawExtras` 与 per-entity 原始字段通过 `ScenarioPropertiesEditor` 表单树（已知/扩展块）、受控未知字段表单（`scenario-unknown-form-<path>`，拒绝空键/保留原型键/冲突键）与逐字段 JSON（schema `any` / 未知键）还原；不依赖整份 Raw JSON 文本编辑，最终导出与源 JSON 递归一致 |
| 投影                         | 场景引用的地图需按配方投影；`apollo_virutal_map` 为语料拼写错误，配方按 `apollo_virtual_map` 处理；无已加载地图时投影只影响渲染/点击坐标换算                                                                                                                                |
| 精确坐标                     | 画布点击只能到像素精度；通过 Inspector 数值字段回填后，位置/数值在容差内与源一致（深比较 `abs 1e-6 / rel 1e-12`）                                                                                                                                                           |
| 导出地图                     | `Export Scenario` 在存在地图实体时会同时导出地图；纯场景复刻时可不依赖地图                                                                                                                                                                                                  |
| 严格验证                     | 必须同时满足 `semanticDiffs` / `rawExtraDiffs` / `jsonDiffs` / `authoredModelDiffs` 全部为空；仅归一化语义为 0 不视为通过                                                                                                                                                   |

## 8. 相关文档

- [精确复刻与验证（操作手册）](./exact-retrace-and-verification.md)
- [Toolbox 下采样与实体属性](./map-downsampling-and-attributes.md)
- [从空白手绘官方地图（0.25 m 下采样）](./draw-map-from-blank.md)
- [全部场景复刻索引（380 个）](./retrace-scenarios/index.md)
- [操作录屏](./operation-videos.md) · [操作录屏画廊](./retrace-gallery.md)
- [具体实例逐步教程（地图 + 场景）](./tutorial-concrete-walkthroughs.md)
