# 新资产（commit ecc1689）能力审计与实现结果

> 日期：2026-12-25  
> 审计对象：commit `ecc1689`（新增 10 张 Apollo 地图、11 个 2026CCF_决赛场景、4 张既有地图的 sidecar 元数据刷新）  
> 实现范围：Wave 1–4 已落地修复（与需求/测试用例同步更新）  
> 配套文档：[功能需求说明书](../superpowers/specs/2026-12-24-feature-requirements.md)、[功能测试用例手册](../superpowers/specs/2026-12-24-feature-test-cases.md)  
> 原始审计报告位于 `.tmp/asset-analysis/`（已 gitignore）；本文档是进入仓库的持久结论。

## 0. 摘要

- **地图**：10 张新地图全部可导入 / 渲染 / 未编辑 round-trip；修复前“编辑一条 lane 属性即改写官方邻居、overlap 与道路边界，甚至丢光 parking/signal overlap”以及 `ParkingLot_V1.0` 导入触发 React #185 崩溃的问题已解决。4 张元数据刷新地图的 `base_map.bin` 未变化，功能无回归。
- **场景**：11 个新场景解析 / 校验 / round-trip 逐值无损，0 diagnostics；全语料 380/380（3 个语料测试 42 条用例）通过。修复前语义编辑缺 `relativeTargetSpeed`、`Ego` 参照、`triggeringEntities`、条件元数据、实体改名/引用同步、扩展块/评分配置入口，以及 5/11 场景加载触发 React #185；现已补齐。
- **手绘（纯 GUI 从空白复刻）**：新地图从“缺少 local-ENU、实体 ID、数值坐标、拓扑编辑、virtual/多段边界、signal 模板错误”提升到可画出语义等价、可被场景按 ID 引用的地图；**逐字段完全复刻官方图仍受限于**变宽逐点采样编辑、道路边界手工边/holes、overlap 手工编辑、`metaInfo.json` 等附属文件。场景方面 11 个新场景均可通过语义表单/地图工具 + 文档表单重建；仅剩余 AND/OR 多条件 storyboard、非 `worldPosition` 位置等通用 OpenSCENARIO 高级构造。

## 1. 范围与方法

| 项       | 内容                                                                                                                                                                                                                                                                   |
| -------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 地图资产 | `assets/map_data/{Curve_Road_V1.0,Junction_V1.0,ParkingLot_V1.0,Straight_Road_V1.0,Xh_2026_contest,apollo_virtual_map,borregas_ave,demo,xh_2025_contest,xh_2025_gs_contest}`；元数据刷新：`san_mateo`、`sunnyvale`、`sunnyvale_big_loop`、`sunnyvale_with_two_offices` |
| 场景资产 | `assets/scenario_sets/6a803b6888402142a8986548/scenarios/`（2026CCF_决赛，11 个 JSON）                                                                                                                                                                                 |
| 审计手段 | 静态代码审计 + 解码资产盘点（`.tmp/asset-analysis/` 脚本）+ develop 上独立副本的探针/Playwright E2E；实现后以单测与真实地图回归验证                                                                                                                                    |
| 判定口径 | **通过** = 能力完整可用；**部分** = 可完成但仍有已知字段/结构限制；**受限** = 可画出语义等价版本但无法逐字段复刻                                                                                                                                                       |

## 2. 新地图逐图判定

### 2.1 10 张新增地图

| 地图                 | 规模（lane / road / 其它 / overlap）                                                                                                        | 导入 / 渲染 / round-trip                                                                                                                                                                     | 编辑已有（修复前 → 修复后）                                                                                                                                                | 纯手绘（修复前 → 修复后）                                                                                                                                  | 仍有限制                                                                                                                               |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `Curve_Road_V1.0`    | 81 / 78 / 0 / 0                                                                                                                             | 通过（无损，header 无 projection，本地米制 ENU）                                                                                                                                             | 部分 → 通过：纯属性编辑不再重算拓扑/overlap/道路边界；几何编辑保留 2 点直边、`virtual`、镜像侧与逐点宽度剖面；道路边界派生为 LEFT/RIGHT 双 edge                            | 受限 → 部分：local-ENU 模式、实体 ID、数值坐标、拓扑覆盖、边界 JSON、`virtual` 可编辑；仍非逐字段                                                          | 变宽逐点编辑、road sample 编辑、`metaInfo.json` 生成                                                                                   |
| `Junction_V1.0`      | 251 / 232 / 28 crosswalk、21 signal / 248                                                                                                   | 通过                                                                                                                                                                                         | 部分 → 通过：signal×lane overlap 不再丢失（signal bbox 合并 boundary+stop_lines）；signal 模板尺寸/朝向对齐官方；overlap ID 保留、全量 reconcile 幂等                      | 受限 → 部分：signal 模板（MIX_3_HORIZONTAL 2.2×0.45 m、z 5.00–5.45、无 bulb location、`Subsignal_sub_N`、4 点序）对齐官方；可手绘车道/道路/人行横道/信号灯 | signal 子灯增删/location 编辑、road boundary holes                                                                                     |
| `ParkingLot_V1.0`    | 41 / 41 / 56 parkingSpace / 60                                                                                                              | 通过；**修复前导入必崩（React #185）**                                                                                                                                                       | 部分（丢光 parking overlap）→ 通过：lane 走廊 bbox + corridor-vs-polygon 接触判定，60 对 lane×parking overlap 可派生且编辑后保留                                           | 不能 → 部分：lane + parkingSpace 多边形可画，60 个 lane×parking overlap 现在能自动派生                                                                     | 变宽/road sample 编辑、附属文件                                                                                                        |
| `Straight_Road_V1.0` | 26 / 22 / 0 / 0                                                                                                                             | 通过                                                                                                                                                                                         | 部分 → 通过：`turn` 仅在创建时推断（不再因拖点覆盖官方 turn）；2 点边界/镜像/`virtual` 保留                                                                                | 受限 → 部分：同 Curve_Road；仍非逐字段                                                                                                                     | 同 Curve_Road                                                                                                                          |
| `Xh_2026_contest`    | 560 / 439 / 9 junction、34 crosswalk、24 signal、1 stop、1 yield、6 speedBump、43 parking、1 area / 618（含 248 crosswalk region）          | 通过（6,072,420 B → 同字节；header 无 projection，UTM 50N 量级坐标）                                                                                                                         | 破坏性重算 → 部分：导入 lane 拓扑钉住（`junction_id: null`、单侧 neighbor 保留）；纯属性编辑零副作用；overlap ID/region/start_s/end_s 保留；道路边界保持 2-edge LEFT/RIGHT | 不能 → 受限：可产出 `Lane_*`/`Signal_*` ID、`virtual=true`、多段边界类型、拓扑、数值坐标与官方 signal 模板；仍不能逐字段复刻                               | 逐点变宽/road sample 编辑、road boundary 手工边/holes、overlap 手工编辑/非 crosswalk region、`metaInfo.json`/`current_start_point.txt` |
| `xh_2025_contest`    | 435 / 349 / 11 junction、38 crosswalk、25 signal、1 stop、4 speedBump、40 parking、2 area / 601                                             | 通过（header 无 projection，UTM 50N）                                                                                                                                                        | 同上                                                                                                                                                                       | 不能 → 受限                                                                                                                                                | 同上                                                                                                                                   |
| `xh_2025_gs_contest` | 224 / 131 / 3 junction、9 crosswalk、8 signal、52 parking、3 area / 280                                                                     | 通过（header 无 projection，UTM 50N）                                                                                                                                                        | 同上（含历史坏 overlap 在参与者存活时保留）                                                                                                                                | 不能 → 受限                                                                                                                                                | 同上                                                                                                                                   |
| `apollo_virtual_map` | 205 / 145 / 6 junction、14 crosswalk、6 signal、3 speedBump、4 parking / 917（含 12 组重复 pair、6 junction×signal、14 crosswalk×junction） | 通过（header UTM 49N；`map.json`/`metaInfo.json` 不参与导入）                                                                                                                                | 部分 → 通过：非 lane pair（junction×signal、crosswalk×junction）纳入派生；重复 pair 全部保留；lane×lane 路口内外规则对齐官方；已有 pair 走廊救援容差                       | 不能（规模 + 字段限制）                                                                                                                                    | 规模极大；逐字段复刻受通用限制                                                                                                         |
| `borregas_ave`       | 60 / 37 / 2 junction、6 crosswalk、15 signal、2 stop / 143（含 15 junction×signal、2 junction×stopSign）                                    | 通过（header UTM 10N；退化 bounds 原样保留）                                                                                                                                                 | 部分 → 通过：官方非 lane pair 保留且可重派；overlap ID 保留                                                                                                                | 不能 → 受限                                                                                                                                                | 通用限制                                                                                                                               |
| `demo`               | 文本 proto：1 lane、1 stopSign、1 overlap；`sim_map.txt`、`routing_map.txt`、`garage_routing.pb.txt`、`default_end_way_point.txt`           | 通过；**修复前 tmerc 头把地图投到北极圈（-102.94°, 73.76°）**；现在按坐标量级自动改用 UTM 10N（Sunnyvale -122.0238°, 37.4088°）；非 Map 文本（routing/landmark）改为严格拒绝，不再导入成空图 | 通过                                                                                                                                                                       | 受限（小图可画，结构与字段仍有通用差异）                                                                                                                   | `routing_map.txt` 编码能力已在 application/IO 层实现，菜单未暴露；文本导出仍无 sim_map.txt 入口                                        |

### 2.2 4 张元数据刷新地图

| 地图                         | 变更                                  | 判定   | 说明                                                           |
| ---------------------------- | ------------------------------------- | ------ | -------------------------------------------------------------- |
| `san_mateo`                  | `map.json` 压缩；新增 `metaInfo.json` | 无影响 | 仅 Dreamview sidecar；`base_map.bin` 未变，round-trip 回归通过 |
| `sunnyvale`                  | `map.json`、`metaInfo.json` 压缩      | 无影响 | 解析后 JSON 语义逐值相等                                       |
| `sunnyvale_big_loop`         | `map.json` 空白/数值格式变化          | 无影响 | 语义相等                                                       |
| `sunnyvale_with_two_offices` | `map.json` 压缩                       | 无影响 | 语义相等                                                       |

> 编辑器只读取 `base_map.*`（`map.json`、`metaInfo.json`、`current_start_point.txt` 仍不读取、不生成）。

### 2.3 地图能力修复要点（对应审计报告 B1–B11）

1. **投影与本地 ENU**：新增 `LOCAL_ENU_PROJ`（identity tmerc）与「Local ENU」选项；header 无 projection 时按采样点坐标量级建议（|x|、|y| ≤ 10 km → local ENU，否则 UTM 50N），并在 ProjPicker 预选 + 提示；tmerc 头与坐标不自洽时回退到原点所属 UTM zone（demo 修复）；从无投影导入的 local-ENU 图导出时保持 header 无 projection/bounds。
2. **严格文本导入**：`decodeMapText` 校验顶层已知字段与 header 字段，拒绝 routing Graph / Landmark / 空文件；导入失败在 StatusBar 显示可关闭错误条。
3. **绘制默认**：signal/stopSign/yieldSign/speedBump/barrierGate 默认 `drawPolyline`（2 点直线，Bezier 保留）；`drawPolyline` 加入 `ALL_DRAW_TOOLS`；polygon 环闭合约定（junction/crosswalk/pncJunction/clearArea/area 闭合，parkingSpace 开放）；新建车道默认边界 `SOLID_WHITE`。
4. **实体 ID 与数值几何**：地图实体 Inspector 的 ID 可编辑（`renameEntity` 原子迁移 key + 级联 lane 拓扑/road sections/overlap/PNC passage/junction 引用；冲突/空值拒绝）；新增数值点表（lane 中心线、polygon、line 首曲线；闭合环按官方约定读写）；写入走与画布拖拽相同的 `setAllEditPoints` 管线。
5. **拓扑与派生**：`classifyEntityChange` 按字段影响面分流（topology / overlap / laneGeometry / roadMembership）；纯属性编辑不触发任何重算；导入 lane 拓扑以会话级哨兵钉住；lane 拓扑字段（pred/succ/neighbor/selfReverse/junctionId）在 Inspector 可编辑并打 `_userOverrides`；`editor_meta` 新增 `user_overrides` 持久化（哨兵不落盘）。
6. **Lane 边界/几何保真**：宽度编辑按比例缩放逐点宽度剖面（不再拍平）；保留镜像车道侧、2 点直边边界、`virtual`、多段 `boundaryType`（Inspector 枚举改写首段 + JSON 文本编辑整表）；边界类型 s 随长度比例缩放；`turn` 仅创建时推断；curve segment 写入真实 `s/start_position/heading/length`；road sample 按剖面缩放。
7. **Signal**：模板对齐官方（尺寸/朝向/点序/z/无 location/子灯 id/类型）；模板派生与导入自定义区分——改 type / 编辑 stop line 只同步模板派生部分，自定义 boundary/subsignals 不被覆盖；Inspector 支持多 stop line 增删与列表展示；signal 编辑点覆盖全部 stop line；整体移动时模板重建、自定义边界刚性平移。
8. **道路边界**：按行驶方向分组，由最外侧 lane 的左右边界生成 `LEFT_BOUNDARY` / `RIGHT_BOUNDARY` edge（官方 2-edge 结构），不再产出单 `NORMAL` 环；仅在 lane 走廊或成员关系变化时重算。
9. **Overlap**：lane 索引 bbox 用走廊；signal/stopSign/yieldSign/barrierGate bbox 合并 polygon 与 stop_lines；parkingSpace 用走廊×多边形接触（新派生 0.5 m、已有 pair 救援 4 m）；lane×lane 仅路口内合并/分流或路口外严格内部穿越；新增非 lane pair（junction×signal、crosswalk×junction、junction×stopSign）；已有 overlap 按 participant pair 复用 ID 与 objects/region/start_s/end_s，几何指纹判定未变则原样保留，unsupported/畸形旧 overlap 在参与者存活时保留，重复 pair 不折叠；reconcile 幂等（二次运行零变更）。
10. **工作台稳定性**：`TaskProgressOverlay` 计时器只依赖任务 `startedAt`，消除进度 tick 导致的 React #185；新增 E2E 回归 `tests/e2e/task-progress-regression.spec.ts`。

## 3. 新场景逐场景判定

### 3.1 11 个 2026CCF_决赛场景

| 文件 ID                    | 描述                                           | 参考地图           | 实体 / 红绿灯 / 事件 / 时长                                                                                                                                                 | 解析 / 校验 / round-trip        | GUI 手绘与编辑（修复前 → 修复后）                                                                                                   | 回放（修复前 → 修复后）                                                                                          | 仍有限制                                     |
| -------------------------- | ---------------------------------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| `67d9397854cb7770116083c3` | 红绿灯场景_1                                   | Xh_2026_contest    | 0 / Signal_5（DISTANCE 60，RED，RED30+GREEN90）/ 0 / 100 s                                                                                                                  | 通过（0 diagnostics，逐值无损） | 通过 → 通过：TL 配时、ego 起终点、2 航点、评分配置                                                                                  | 通过                                                                                                             | 字节级还原需表单/raw 处理空壳与 wrapper 字段 |
| `67d93a3862b4726a078e9848` | 红绿灯场景_2                                   | Xh_2026_contest    | 1 static / Signal_5（DISTANCE 60，RED，RED180）/ 0 / 100 s                                                                                                                  | 通过                            | 部分（实体名/ID 只读）→ 通过：名称 `9259`/ID 可编辑并同步引用                                                                       | 通过                                                                                                             | 空 maneuverGroup 需表单/raw                  |
| `687f5007426fdb27e445b857` | 泊车位启停_2                                   | xh_2025_gs_contest | 14 vehicle + 5 static / 0 / 0 / 210 s                                                                                                                                       | 通过                            | 部分 → 通过：19 实体可放置/改名/改 ID/轨迹逐点编辑                                                                                  | 通过                                                                                                             | 38+ 实体手工录入仍繁琐                       |
| `68807f68acb664b1d65609c2` | 泊车位启停_1（`descriptionEn`=泊入泊出_3修改） | xh_2025_gs_contest | 13 vehicle + 2 static + 1 ped / Signal_26（DISTANCE 150，RED，4 相位）/ **1 event**（`relativeTargetSpeed` factor 0.5 → Ego，rate 2；`relativeDistance ≤ 50` → Ego）/ 210 s | 通过                            | 部分（事件关键字段无 UI、新建相对距离参照不能选 Ego）→ 通过：相对速度动作、Ego 参照、triggeringEntities、条件名/edge/delay 均可编辑 | 部分（车道路由失败、start.heading 被忽略、事件不触发）→ 通过（Lane_2066→Lane_1947 路由、起点朝向保持、事件触发） | —                                            |
| `6880ae2cc034210021ff892e` | 左转场景_1                                     | xh_2025_gs_contest | 24 static（0.2×0.2×1）/ 0 / 0 / 100 s；3 扩展块                                                                                                                             | 通过                            | 部分（扩展块仅 schema 表单）→ 通过（扩展块一键补齐 + spawnPoints 编辑）                                                             | 通过（车道路由）                                                                                                 | 密集锥桶无可行绕行间隙时仍可能被挡停         |
| `6880ae2cc034210021ff892f` | 左转场景_2                                     | xh_2025_gs_contest | 24 static / 0 / 0 / 100 s；3 扩展块                                                                                                                                         | 通过                            | 同上                                                                                                                                | 通过                                                                                                             | 同上                                         |
| `6880ae2cc034210021ff8930` | 左转场景_3（`descriptionEn`=左转）             | xh_2025_gs_contest | 24 static / 0 / 0 / 100 s；3 扩展块                                                                                                                                         | 通过                            | 同上；源数据 `autoCarInfo.end` 与末航点相差 106 m，现给出 warning                                                                   | 部分（末航点不一致导致规划失败、直线兜底并回溯 106 m）→ 通过（忽略不一致航点后按车道到 `end`；偏差有 warning）   | 源文件偏差仍被忠实保留；密集锥桶限制同上     |
| `69d520a3b58e96002b6da07b` | U形弯道场景_1                                  | Xh_2026_contest    | 3 static（2×0.2×0.2×2、1×10×4×2；name≠id）/ 0 / 0 / 100 s；3 扩展块                                                                                                         | 通过                            | 部分（name≠id 不可编辑、删除残留 maneuverGroup）→ 通过（name/apolloId 可改且引用同步、删除清理 storyboard）                         | 部分（U 形路线规划失败直线）→ 通过（经相邻 U-turn 车道 `Lane_1955` 路由）                                        | 空 maneuverGroup 需表单/raw                  |
| `69d520a3b58e96002b6da07c` | U形弯道场景_2                                  | Xh_2026_contest    | 3 static / 0 / 0 / 100 s；3 扩展块 + `dynamicTrafficFlowConfig`（1 spawnPoint）                                                                                             | 通过                            | 部分 → 通过（spawnPoints 专用编辑器）                                                                                               | 部分（直线）→ 通过（U-turn 车道路由）                                                                            | 同上                                         |
| `6a31693721269e001ddca12d` | 施工区域通行_1                                 | Xh_2026_contest    | 2 vehicle + 36 static / 0 / 0 / 100 s；3 扩展块                                                                                                                             | 通过                            | 部分（38 实体名称/ID 只读、扩展块仅表单）→ 通过                                                                                     | 部分（车道锥桶挡住 ego，停在 x≈424017.76）→ 通过（相邻车道避障绕行，屏障车保持原始位姿）                         | 38 实体手工录入繁琐                          |
| `6a31693721269e001ddca12e` | 施工区域通行_2                                 | Xh_2026_contest    | 2 vehicle + 36 static / 0 / 0 / 100 s；3 扩展块                                                                                                                             | 通过                            | 同上                                                                                                                                | 部分（起点在锥桶后立即停）→ 通过（避障绕行）                                                                     | 同上                                         |

### 3.2 语料测试 380/380

- 新增 11 个场景后，三个语料测试的期望计数由 369 更新为 **380**：
  - `src/io/scenario/__tests__/schemaCompleteness.test.ts`：380 个场景 0 个 `unknown-key`、0 个 `error` 诊断（11 个新文件亦 0 warning）。
  - `src/io/scenario/__tests__/corpusRoundTrip.test.ts`：380 个场景 `parse → serialize` 逐值无损（`parsed === 380`）。
  - `src/io/scenario/__tests__/corpusGuiAuthoring.test.ts`：380 个场景均可从 `makeBlankScenario` 仅用 schema/表单操作重建（raw 相等、serialize 相等、校验无 error/unknown-key）。
- 结果：**Test Files 3 passed (3) / Tests 42 passed (42)**；`officialMapFidelity.test.ts` 覆盖全部 16 张 `map_data`（含新图）通过。
- 仅计数断言本身在修改前失败，无内容性失败；`contentExtraction.test.ts` / `fidelity.test.ts` 因读取 `~/.apollo` 外部语料在 develop 上跳过，不属于本次范围。

## 4. 已实现能力清单（Wave 1–4）

### 4.1 地图 IO、投影与 Header

- header 无 projection 的导入：按采样点坐标量级建议 local-ENU 或 UTM 50N，ProjPicker 预选并显示提示；支持 Local ENU 方法页。
- 已声明 tmerc 头与坐标不自洽时回退到原点所属 UTM zone（demo → UTM 10N；回退结果不额外提示，导入后地图位置即正确）。
- local-ENU 导入且未显式切换投影的图，导出保持 header 无 projection/bounds；显式切换投影时才写入 projection/bounds。
- 文本 proto 严格校验：非 Map 文本（routing Graph、Landmark、routing request）与空文件明确报错，不覆盖当前地图。
- 导入失败在 StatusBar 显示错误条（可关闭）；`exportApolloRoutingText` 提供 `routing_map.txt` 编码（application/IO 层）。
- 导出/导入保留未知字段与 header 未建模字段；`editor_meta` 新增 `user_overrides` 并随 .bin 往返。

### 4.2 地图绘制、几何与编辑

- 线状元素默认 `drawPolyline`（2 点直线），保留 `drawBezier`；`drawPolyline` 进入工具集。
- polygon 环闭合约定按元素类型：闭合（首尾同点）vs 开放（parkingSpace）。
- 新建 lane 默认边界 `SOLID_WHITE`；curve segment 元数据（`s/start_position/heading/length`）按真实几何计算。
- 数值几何点编辑器：lane 中心线、polygon 类实体、line 类实体（stopSign/yieldSign/speedBump/barrierGate）逐点 x/y 编辑、增删点、闭合环自动处理；写入走统一 `setAllEditPoints`。
- 实体 ID 重命名：校验空/非法/冲突，迁移 key 并级联拓扑引用、road sections、overlap objects/region id、PNC passages、junction 绑定、overlapIds；派生 overlap/region id 仅在原值等于规范派生形式时同步改名（官方 `Overlap_*` 不改）；不触发派生管线，清空相关缓存；一次改名一条 undo。
- 画布编辑点增强：signal 覆盖全部 stop line 曲线；多 stop line 按原分段回写；signal 整体移动同步模板/自定义边界与子灯 location。

### 4.3 派生、拓扑、Overlap 与道路边界

- mutation pipeline 按字段影响面分流：纯属性（speed_limit/turn/direction/type/boundaryType/virtual/heading/subsignals/signInfo 等）不触发 topology/overlap/roadBoundary；parentage-only 变更保留官方拓扑。
- 导入 lane 拓扑以会话级哨兵钉住（`junction_id: null`、单侧 neighbor 等不被几何编辑或全量 reconcile 改写）；Inspector 手动修改的拓扑字段写入 `_userOverrides` 并持久化到 `editor_meta`。
- lane derive：宽度按比例缩放逐点宽度剖面；保留镜像侧、2 点直边边界、`virtual`、多段 `boundaryType`（s 按长度比例缩放）；road samples 按剖面缩放；`turn` 仅创建时推断。
- road boundary：按方向分组生成 `LEFT_BOUNDARY`/`RIGHT_BOUNDARY` 两条外缘 edge（取最外侧 lane 边界曲线）。
- overlap reconcile：走廊 bbox、signal 多几何原语 bbox 合并、parking 走廊接触判定、已有 pair 救援容差、lane×lane 路口内外规则、非 lane pair 规则、已有 ID/objects/region/start_s/end_s 保留、几何指纹判定不变即原样、unsupported 旧 overlap 保留、重复 pair 保留、幂等。
- 工具箱「重算 Overlap」与全量 reconcile 对官方地图幂等；新增 `reconcileOfficialMaps.test.ts` 覆盖官方地图。

### 4.4 Inspector 地图表单

- 所有主要地图实体（lane、road、signal、stopSign、pncJunction、area、barrierGate、junction、parkingSpace、crosswalk、speedBump、yieldSign、clearArea、rsu）的 ID 可编辑。
- lane：`leftBoundaryEntries` / `rightBoundaryEntries` JSON 文本编辑整表；`leftVirtual` / `rightVirtual` 枚举；`junctionId`、pred/succ/各 neighbor、selfReverse 文本编辑（逗号/空白分隔，按集合比较避免编辑中误写）。
- signal：stop line 列表（点数/长度/删除）+ 添加；type 变更仅同步模板派生几何；保留自定义 boundary/subsignals；regenerate 按钮显式重建。
- 几何点表接入 lane、polygon 类与 line 类表单/只读表单。

### 4.5 场景模型与编辑

- 障碍物：`miscObject` 独立 kind 与真实尺寸/类别；保留 vehicle 的完整 `vehicleCategory`（含非 car/bicycle）；OS `unknown` 不再被折叠为 staticObstacle；vehicle↔bicycle 切换就地改 category 保留其它子字段。
- 障碍物身份：`name` 可编辑（OS 非空且唯一，classic 只读），改名同步 raw 中全部 `entityRef` 与归一化事件引用；`apolloId` 可编辑（非负整数且唯一）；删除障碍物清理 storyboard 中 actors、空 maneuverGroup 与引用它的事件；移除最后一个轨迹顶点时删除 routingAction。
- 位姿同步：移动/旋转障碍物同步变换轨迹顶点（单顶点严格跟随；多顶点按增量平移/旋转，顶点 heading 同步）。
- 事件：`relativeTargetSpeed` 完整编辑（entityRef/valueType/value），存在时忽略绝对 targetSpeed；所有实体引用下拉始终包含 `Ego` + 全部实体 + 当前值；新建/切换 relativeDistance 默认参照 `Ego`；`triggeringEntities` rule（any/all）与 entityRefs 编辑；条件 `name`/`conditionEdge`/`delay` 编辑；action name 编辑；多动作事件保持。
- 校验规则：悬空 entityRef（Ego 豁免）warning、重复实体名 error、重复 apolloId warning、空 `polyline.vertices` warning、`routingRequest` 首末航点与 `autoCarInfo.start/end` 不一致 warning（3 mm 容差，8930 命中）。
- 参考地图绑定：新场景/隐式未命名场景从已加载地图推导 `logicFile.filepath`（`modules/map/data/<name>`），header/info 带 mapId 时一并写入；Scenarios 侧栏显示声明地图与 match/mismatch/notLoaded 状态；渲染投影优先使用已加载地图 CRS。

### 4.6 场景文档编辑器与 Scenarios 面板

- PropertiesEditor：搜索框、全部展开/折叠；扩展块专用区块（`intelligentObstacleConfig`、`realisticPerceptionConfig`、`dynamicTrafficFlowConfig`）带语料默认值一键添加与 spawnPoints 增删/字段编辑；评分配置区块（`baseGradeConfigFile` datalist、`deselectDefaultMetric` 指标列表、Checkpoint 快捷添加、按基础配置过滤候选指标）。
- 表单/raw 编辑保持 preserve-and-patch：模型缺省的键不写回；实体删除、轨迹清空、条件元数据默认值不破坏 round-trip。

### 4.7 场景仿真与回放

- 车道路由：successor + 相邻车道变道边（带变道代价与横向混合过渡）；航点链不可路由时依次忽略不一致航点/中间航点重试，最终到 `autoCarInfo.end`（8930 修复；69d 7c 经相邻 U-turn 车道）。
- 起点朝向：均匀路径与仿真路径在 t=0 保持 `start.heading`，随后平滑转向路径切线。
- 静态障碍避障：沿规划路线投影选择前车，按真实盒尺寸判定车道内阻挡；相邻车道可行时规划变道绕行（6a31 施工区锥桶）；所有车道均被挡时保持原路线（ego 可能停住）。
- 单顶点静止 vehicle 不再被当作智能车道跟随者，保持作者位姿；移动的单顶点 vehicle 仍可智能跟随。
- 触发/动作：`relativeTargetSpeed` 在 engine 中生效；relativeDistance 触发支持 Ego；时长由 stopTrigger 仿真时间决定。

### 4.8 工作台稳定性

- `TaskProgressOverlay` 计时 effect 仅依赖任务 `startedAt`，进度 tick 不再重建 interval / 触发 React #185。
- StatusBar 新增导入/导出错误条（`status-last-error`，可关闭）。
- 新增 E2E 回归 `tests/e2e/task-progress-regression.spec.ts`；修复前 `ParkingLot_V1.0` 导入 3/3 崩、5/11 场景加载 pageerror 的现象不再出现。

## 5. 仍存在的已知限制（诚实清单）

### 5.1 地图

1. **逐点变宽 / road sample 编辑**：宽度字段按比例缩放剖面，但没有逐点 sample/road sample 表格；无法手工新增/逐点改宽度剖面。
2. **道路边界**：自动派生为 LEFT/RIGHT 双 edge，但没有手工边类型编辑、holes 编辑或「保留原边界不自动覆盖」开关；lane 几何变化仍会重算受影响 road 的边界。
3. **Overlap**：仍不能手动创建/删除 overlap 或编辑 participants/start_s/end_s；region polygon 仅 lane×crosswalk 自动派生并可 pin，不能手工编辑顶点；非 crosswalk pair 不派生 region。
4. **Signal 子灯**：可改已有子灯类型、增删 stop line，但不能增删子灯或编辑子灯 id/location；`signInfo` 仅支持 `NO_RIGHT_TURN_ON_RED`。
5. **多段 central curve**：拖动 lane 顶点仍把多段中心线合并为单段（官方新图均为单段，不受影响；通用导入地图需注意）。
6. **Road section 管理**：不能 rename/reorder section，非空 section 不能直接删除；road 无画布绘制工具、无数值点编辑。
7. **附属文件与原始字段**：`metaInfo.json`、`current_start_point.txt` 不读取也不生成；地图无 raw proto/JSON 字段编辑器；`parkingLot` / `speedControl` 仍为未支持的死类型。
8. **文本导出**：`routing_map.txt` 编码已在 application/IO 层实现但未接入菜单/命令面板；`sim_map.txt` 仍无导出入口。
9. **手绘工作量**：xh 系列/avm 规模下，纯 GUI 手绘语义等价地图仍不现实（数千实体 + overlap）。

### 5.2 场景

1. **Storyboard 高级结构**：仅建模「首组首条件」；不支持 AND/OR 多条件组、`speedCondition`、act/story 触发条件、event priority / maxExecutionCount、`selectTriggeringEntities` 语义（序列化按 `any` + 所属 actor 输出）。
2. **非 `worldPosition` 位置**：relative/road/lane 等位置变体不在归一化模型内，语义编辑不会修改（由 schema 表单/raw 保留）；`miscObject`/classic 的完整子字段仍仅表单/raw。
3. **红绿灯颜色**：`UNKNOWN`/`BLACK` 仍折叠为 `RED`；`defaultTlConfig` 未建模。
4. **轨迹/点编辑**：轨迹顶点仅表单数值编辑（地图上不可选/拖拽），z 与 time 仅 schema 表单；航点/停车点 h/z 仅表单；时间轴只读。
5. **扩展块/评分**：`gradeConfig` 内联指标无专用构造器（表单/raw），仿真不评分；空白场景骨架与官方文件仍有空壳字段差异（`trafficLights: []`、`startVelocity: 0`、静态障碍不自动生成 1 顶点 routingAction 与空 maneuverGroup），字节级还原需表单/raw。
6. **场景集与地图解析**：`scenario_set.json` 不读取，仍单文件打开；不自动加载参考地图（仅提示 match/mismatch）。
7. **导出**：只导出 Apollo JSON（xosc 仅导入，1.0 baseline + 诊断）；无保存前校验阻断。
8. **预览语义**：不模拟评分/碰撞扣分；非 worldPosition 位置不解析；密集静态障碍且无可行相邻车道时 ego 仍会被挡停；8930 的 end≠末航点偏差按 warning 提示但文件仍原样保留。
9. **Classic 场景**：`agent` 扩展字段、顶层 `routingRequest`、`gradeConfig` 等仅表单/raw；经典实体名由 `agent.id` 派生不可单独改名。

### 5.3 通用

- 多实体复制/粘贴仍只复制主选区；已绘制 bezier/arc lane 仍不支持中心整体拖拽（需逐点拖）。
- 只读模式/许可与本次资产无关，行为不变。

## 6. 验证与测试资产

| 验证项                                             | 结果                                                                                                                   |
| -------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| 语料三测试（380 场景）                             | 3 files / 42 tests passed（schemaCompleteness 0 unknown/error；corpusRoundTrip 380 无损；corpusGuiAuthoring 380 重建） |
| 官方地图 fidelity（16 张 `map_data`）              | passed                                                                                                                 |
| 官方地图 overlap reconcile（含 avm/borregas/新图） | `reconcileOfficialMaps.test.ts` passed（ID/objects/region 保留 + 幂等）                                                |
| 地图管线作用域                                     | `mapMutationPipelineScope.test.ts`、`mapTopologyImport.test.ts`、`mapStore.rename.test.ts` passed                      |
| 场景实体/触发/引用/生命周期                        | `scenarioEntityCategoryTrigger.test.ts`、`schemaReferenceRules.test.ts`、`obstacleLifecycle.test.ts` passed            |
| 真实地图回放回归                                   | `realMapScenarios.test.ts`（69d 7c U-turn、68807 事件、8930 end 路由、6a31 避障、892e 左转）passed                     |
| 工作台稳定性 E2E                                   | `tests/e2e/task-progress-regression.spec.ts` 新增                                                                      |
| 全量单测 / 类型检查                                | 3625 条单测通过（2 个已知基线失败：`mapEventRouterHelpers.test.ts`、`apollo-io.spec.ts`）；`tsc --noEmit` 通过         |

新增主要测试文件：`entityIdField.test.ts`、`geometryPointsEditor.ssr.test.tsx`、`scenarioEventsEditorHelpers.test.ts`、`scenarioObstacleIdentityForm.ssr.test.tsx`、`scenarioTriggerCategoryEditor.ssr.test.tsx`、`signalFormModel.test.ts`、`laneGeometry.test.ts`、`reconcileOfficialMaps.test.ts`、`drawFactory.test.ts`、`interpolate.test.ts`、`laneEntityCreation.test.ts`、`laneRoadRealMap.test.ts`、`obstacleLifecycle.test.ts`、`scenarioEntityCategoryTrigger.test.ts`、`schemaReferenceRules.test.ts`、`avoidance.test.ts`、`realMapScenarios.test.ts`、`mapMutationPipelineScope.test.ts`、`mapStore.rename.test.ts`、`mapTopologyImport.test.ts`、`scenarioObstacleCategoryStore.test.ts`。

## 7. 参考

- 需求基线：[2026-12-24-feature-requirements.md](../superpowers/specs/2026-12-24-feature-requirements.md)
- 验收用例：[2026-12-24-feature-test-cases.md](../superpowers/specs/2026-12-24-feature-test-cases.md)
- 架构说明：`docs/architecture/overlap-derivation.md`、`docs/architecture/derive-engine.md`、`docs/architecture/entityops.md`
- 原始审计报告（不入库）：`.tmp/asset-analysis/{cap-map,cap-scenario,Map2026,Map2025,MapSimple,MapVirtual,MapMeta,ScenA,ScenB,ScenC,CorpusTestsNew,EditorImportE2E}.md`
