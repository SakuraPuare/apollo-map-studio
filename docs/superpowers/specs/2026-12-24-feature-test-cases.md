# Apollo Map Studio 功能测试用例手册

> 日期：2026-12-24  
> 对应需求：`docs/superpowers/specs/2026-12-24-feature-requirements.md`  
> 用法：按章节顺序人工验收；每条用例记录 `通过 / 失败 / 阻塞`，失败时附截图、控制台日志、导出文件。  
> 优先级：**P0** 阻止核心链路；**P1** 重要体验/数据正确性；**P2** 辅助/边界能力。

## 0. 测试环境与约定

| 项            | 说明                                                                                              |
| ------------- | ------------------------------------------------------------------------------------------------- |
| Web 模式      | `pnpm dev`，浏览器打开 `http://localhost:5173/`                                                   |
| Electron 模式 | `pnpm electron:dev`；桌面端用例必须实际启动 Electron                                              |
| 测试地图      | `assets/map_data/` 官方地图；至少选 `san_mateo`、`sunnyvale_loop`、`sunnyvale`、`xh_2024_contest` |
| 空地图        | 新建/未导入状态；画布无实体                                                                       |
| 官方语料      | `sunnyvale_loop` 含 3061 lanes / 1780 roads / 6525 overlaps，可用于性能/重叠检查                  |
| 可访问性      | 键盘操作 + 浏览器 DevTools Accessibility/axe 辅助                                                 |
| 结果记录      | 每条用例给出 `结果`、`实际现象`、`证据`、`缺陷严重级`                                             |

### 0.1 手册使用方式

1. 先执行 **A. 冒烟与核心链路**，确认应用可启动、能导入、能画、能导出。
2. 再按模块逐条执行 `TC-*`；同一编号测试用例对应 `FR-*`。
3. 最后执行 **Z. 充分性与缺口评估清单**，从“用户是否能完成目标”角度判断 UI 是否足够。

---

## A. 冒烟与核心端到端用例（P0）

| 用例                          | 对应                      | 前置                          | 步骤                                                    | 预期结果                                                                         |
| ----------------------------- | ------------------------- | ----------------------------- | ------------------------------------------------------- | -------------------------------------------------------------------------------- |
| TC-SMOKE-01 启动 Web          | FR-01-01                  | 依赖已安装                    | `pnpm dev`，打开 localhost                              | 无白屏/控制台致命错误；出现菜单、Activity Bar、地图区域、StatusBar               |
| TC-SMOKE-02 启动 Electron     | FR-01-01 / FR-14-01       | 构建依赖已安装                | `pnpm electron:dev`                                     | Electron 窗口出现；桌面标题栏/菜单/地图正常；无启动报错                          |
| TC-SMOKE-03 导入官方 base_map | FR-03-01 / FR-12-01       | 准备 `san_mateo/base_map.bin` | File → Import Apollo Map → 选文件；等待任务完成         | 进度条显示阶段并完成；地图渲染 lanes/roads；StatusBar 显示文件名/lane/road 数量  |
| TC-SMOKE-04 导入后导出        | FR-12-01 / FR-15-02       | TC-SMOKE-03                   | File → Export Apollo Map (.bin)，保存                   | 下载成功；文件能再次导入；元素数量/类型基本一致；无崩溃                          |
| TC-SMOKE-05 画一条 lane       | FR-04-01/09               | 新建/空地图                   | 选 lane → 选 drawBezier → 画 2+ 锚点 → 双击完成         | 地图出现 lane；boundaries/samples/length 已生成；LayerTree/Inspector 出现该 lane |
| TC-SMOKE-06 画一个路口        | FR-04-12                  | 空地图                        | 选 junction → drawPolygon → 画闭合并完成                | 出现 junction polygon；Inspector 显示 junction 字段                              |
| TC-SMOKE-07 编辑 lane         | FR-05-02/03 / FR-06-02    | TC-SMOKE-05                   | 选 lane → 拖控制点/整体移动                             | 中心线/边界/采样点更新；Inspector Length 更新；可 Undo                           |
| TC-SMOKE-08 导出 sim/routing  | FR-12-03/04               | 任意有 lane 的图              | File → Export sim_map (.bin)、Export routing_map (.bin) | 下载 `sim_map.bin` / `routing_map.bin`；输出可被对应 proto 解码                  |
| TC-SMOKE-09 全量官方地图验收  | FR-03-01 / FR-12-01/03/04 | 6 张官方地图                  | 逐张导入 → 导出 base/sim/routing                        | 全部成功；不崩溃；基础透视统计一致                                               |

---

## B. 工作台与布局（FR-01）

| 用例                             | 对应                | 步骤                                              | 预期结果                                                                                          |
| -------------------------------- | ------------------- | ------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| TC-UI-01 菜单展开/关闭           | FR-01-02            | 点击 File，再点击外部/Esc                         | 菜单展开显示条目；外部点击/Esc 关闭；无残留                                                       |
| TC-UI-02 阶段切换                | FR-01-03            | 点击“1 地图 / 2 场景”阶段按钮                     | appMode 切换；状态栏显示对应模式；阶段编号/图标与文档圆点可见；场景模式显示 Timeline/场景相关面板 |
| TC-UI-03 Activity Bar 切换       | FR-01-04            | 依次点击 Outline/Layers/Search/Scenarios/Settings | 侧栏内容对应切换；Settings 弹模态；当前按钮高亮                                                   |
| TC-UI-04 ToolStrip 元素/工具联动 | FR-01-05            | 选 lane，再选 polygon 元素                        | 工具槽只显示该元素允许工具；默认工具自动选中；切换元素时旧预览清理                                |
| TC-UI-05 Dockview 拖拽/缩放      | FR-01-06            | 拖动 Inspector/Toolbox 面板、调整尺寸、刷新页面   | 面板可移动/缩放；刷新后布局保持                                                                   |
| TC-UI-06 重置布局                | FR-01-07            | 修改布局后 File/Settings → Reset Layout           | 确认/执行后恢复默认布局并重新加载                                                                 |
| TC-UI-07 面板隐藏/显示           | FR-01-06            | View 菜单切换 Outline/Inspector/Toolbox/Timeline  | 面板显隐与菜单勾选状态一致                                                                        |
| TC-UI-08 StatusBar 信息          | FR-01-08            | 导入地图，移动鼠标，切换 grid/snap，切换模式      | 显示模式/编辑器状态/实体数/文件名 lane/road/许可/grid/snap/经纬度/缩放；数值随操作变化            |
| TC-UI-09 任务进度浮层            | FR-01-09            | 导入大图或导出                                    | 浮层在耗时后出现；显示标签、detail、进度；完成后消失                                              |
| TC-UI-10 About/帮助              | FR-01-10 / FR-14-09 | 打开 About、点击 Help Documentation               | 版本信息显示；帮助可打开（桌面离线/网页对应）                                                     |
| TC-UI-11 Command Palette 开关    | FR-01-11            | 点工具栏按钮或 ⌘K；Esc                            | 对话框打开；搜索框聚焦；Esc/点击背景关闭                                                          |
| TC-UI-12 面板注册顺序            | FR-01-12            | 打开 View 菜单与侧栏                              | 菜单顺序、面板默认显隐与注册定义一致；重复初始化无重复菜单                                        |

---

## C. 文档、坐标与 Header（FR-02）

| 用例                               | 对应                | 步骤                                                               | 预期结果                                                                |
| ---------------------------------- | ------------------- | ------------------------------------------------------------------ | ----------------------------------------------------------------------- |
| TC-DOC-01 导入文档信息             | FR-02-01            | 导入 `san_mateo/base_map.bin`                                      | StatusBar/Outline 显示 filename、counts、projString；source 为 imported |
| TC-DOC-02 新建地图/导出选投影      | FR-02-08 / FR-12-09 | 空地图绘制一个 lane → 导出 bin                                     | 弹出 ProjPickerDialog；填写有效 PROJ.4 后成功导出；取消则无下载         |
| TC-DOC-03 ProjPicker 预设/UTM 推断 | FR-02-03            | 打开 ProjPicker，选择 UTM 预设/Local ENU/输入无效串                | 预设与 Local ENU 可选中；无效 PROJ 报错误；有效后确认返回投影           |
| TC-DOC-04 无 projection 地图导入   | FR-02-03            | 导入 `xh_2024_contest/base_map.bin`（header 无 projection）        | 弹出 ProjPickerDialog；选 UTM 后地图位置合理；取消则无地图被写入        |
| TC-DOC-05 OpenDRIVE 投影 fallback  | FR-02-04            | 导入无 geoReference 或错误 geoReference 的 `.xodr`                 | 弹窗选择；若仍无效显示 identity fallback 诊断；地图可加载               |
| TC-DOC-06 Header 显示              | FR-02-05            | 导入有 header 的地图，打开 Outline 底部                            | version/date/district/rev/vendor/bounds/projection 正确显示，缺失为 `—` |
| TC-DOC-07 Header 编辑与导出        | FR-02-06/07         | 在 MapMetadataForm 编辑 version/date/vendor；导出 bin；重新导入    | 新值保留；清空字段导出后不存在；projection/bounds 未被文本字段破坏      |
| TC-DOC-08 Creation 文档记忆        | FR-12-10            | 新建地图 → 选投影 → 导出 bin；再次导出                             | 第二次不重复弹投影（已记住 created 文档）；StatusBar 文档信息更新       |
| TC-DOC-09 无投影地图建议           | FR-02-09            | 导入 `Curve_Road_V1.0`（本地米制）与 `Xh_2026_contest`（UTM 量级） | 前者预选 Local ENU，后者预选 UTM 50N；对话框显示建议提示；可改选        |
| TC-DOC-10 tmerc 头修正             | FR-02-10            | 导入 `demo`（tmerc 头 + UTM 10N 坐标）                             | 投影自动回退为 UTM 10N，地图落在 Sunnyvale；不落到北极圈                |
| TC-DOC-11 local-ENU 导出保真       | FR-02-11 / FR-12-05 | 导入 `Curve_Road_V1.0`，不改投影直接导出 bin，再导入               | 导出 header 无 projection/bounds；本地米制坐标值保持；再导入不弹投影框  |

---

## D. 导入（FR-03）

| 用例                          | 对应                | 步骤                                                             | 预期结果                                                                        |
| ----------------------------- | ------------------- | ---------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| TC-IMP-01 bin 导入            | FR-03-01            | 选择 `san_mateo/base_map.bin`                                    | 成功替换文档；地图渲染；任务进度完整                                            |
| TC-IMP-02 txt/pb.txt 导入     | FR-03-01            | 选择官方 `.txt` 或 `.pb.txt`                                     | 按文本解码；实体/统计与 bin 等价（如可用）                                      |
| TC-IMP-03 OpenDRIVE 导入      | FR-03-02            | 选择 `src/io/opendrive/__fixtures__/esmini-straight_500m.xodr`   | 转换实体显示；OpenDRIVE sidecar/diagnostics 记录；source=opendrive；无异常      |
| TC-IMP-04 取消文件选择        | FR-03-03            | 打开导入后点取消                                                 | 不改变当前地图/文档；无错误消息                                                 |
| TC-IMP-05 损坏文件            | FR-03-04            | 选择非 proto/随机字节 `.bin` 或损坏 txt                          | 显示 Import failed；应用不死机；原文档不被破坏（或明确清空）                    |
| TC-IMP-06 任务进度阶段        | FR-03-03            | 导入大图观察任务浮层/日志                                        | 出现 Decoding → Projecting → Building editable → Sending → Applying；最终结束   |
| TC-IMP-07 官方数据保真        | FR-03-05 / FR-15-02 | 导入 `sunnyvale_loop` 后立即导出                                 | 不强制全量重算 topology/overlap；官方 overlap/topology 核心字段保留；再导入正常 |
| TC-IMP-08 跨类型同 ID         | FR-03-06            | 导入 `sunnyvale_loop`                                            | road id `1` 与 clear_area id `1` 不互相覆盖；导出后两者都存在                   |
| TC-IMP-09 计数与 sidecar 清理 | FR-03-07/08         | 先导入 xodr，再导入 Apollo map                                   | 文档 counts 更新；旧 OpenDRIVE resolver 被清除                                  |
| TC-IMP-10 大图主线程响应      | FR-03-10            | 导入 `sunnyvale_big_loop`，观察 UI                               | 主线程仍可交互/显示进度；不长时间冻结                                           |
| TC-IMP-11 重复导入            | FR-03-01            | 连续导入两张不同地图                                             | 第二张替换第一张；旧实体/旧状态不残留；可选中新实体                             |
| TC-IMP-12 严格文本导入        | FR-03-11            | 分别选择 `demo/routing_map.txt`、`garage_routing.pb.txt`、空 txt | 报错“Not an Apollo HD Map text proto…”；不导入空图；当前地图保持不变            |
| TC-IMP-13 导入错误提示        | FR-03-04            | 触发一次导入失败（损坏文件/非 Map 文本）                         | StatusBar 出现可关闭错误条；console 有 `Import failed`；应用可继续操作          |
| TC-IMP-14 header/覆盖往返     | FR-03-12 / FR-06-08 | 导入官方图不编辑直接导出；手绘 lane 改拓扑后导出再导入           | 未编辑导出不新增空 `editor_meta`；`user_overrides` 往返保留；未知字段不丢       |

---

## E. 元素与绘制（FR-04）

### E.1 绘制工具通用

| 用例                             | 对应                | 步骤                                                   | 预期结果                                                                                      |
| -------------------------------- | ------------------- | ------------------------------------------------------ | --------------------------------------------------------------------------------------------- |
| TC-DRAW-01 drawPolyline          | FR-04-01            | 选任意支持元素/草图，选 Polyline；点 3+ 点；双击/Enter | 预览线跟随鼠标；完成后实体/草图点上；Discrete 取消不留残留                                    |
| TC-DRAW-02 drawPolyline 取消     | FR-04-01            | 画到一半按 Esc                                         | 取消绘制；无临时实体；FSM 回 idle                                                             |
| TC-DRAW-03 drawBezier 锚点       | FR-04-02            | 选 Bezier，点击多点并从第 2 点拖拽手柄，双击结束       | 生成贝塞尔曲线；手柄影响曲率；末锚点保留                                                      |
| TC-DRAW-04 drawArc               | FR-04-03            | 选 Arc，点起点/中点/终点                               | 生成正确圆弧；切换工具后旧预览消失                                                            |
| TC-DRAW-05 drawRotatedRect       | FR-04-04            | 选 Rectangle，拖出矩形                                 | 生成旋转矩形；第三点方向决定长短边；可继续旋转/缩放                                           |
| TC-DRAW-06 drawPolygon           | FR-04-05            | 选 Polygon，点 4 点后双击/Enter                        | 闭合多边形；无重复最后点；Esc 可取消                                                          |
| TC-DRAW-07 drawCatmullRom        | FR-04-06            | 选 CatmullRom，点 3+ 控制点并完成                      | 生成平滑曲线；不穿越控制点外异常区域                                                          |
| TC-DRAW-08 工具约束              | FR-04-07            | 切 lane/junction/signal/road 等元素，观察 ToolStrip    | 只显示允许工具；线状元素默认 drawPolyline（Bezier 可选）；road 无绘制工具；切换后默认工具正确 |
| TC-DRAW-09 绘制中 Inspector/草图 | FR-04-08 / FR-04-26 | 画到一半选中/查看 Inspector，再完成                    | 绘制中可显示 DrawingForm/预览；草图不进入 Apollo 导出（导出验证）                             |

### E.2 各类元素

| 用例                                | 对应                | 步骤                                                                                              | 预期结果                                                                                                |
| ----------------------------------- | ------------------- | ------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| TC-ELEM-01 画 Lane                  | FR-04-09/11         | 选 lane（drawBezier/drawArc），画 2+ 锚点完成                                                     | lane 进入地图/树；有 centerline、左右 boundary、samples、长度；边界类型按设置/工具；导出包含 lane       |
| TC-ELEM-02 画 Junction              | FR-04-12            | 画 polygon/rotatedRect junction                                                                   | junction polygon 出现；可选中/拖拽；lane 进入 junction 后 junctionId 派生                               |
| TC-ELEM-03 画 PNCJunction           | FR-04-13            | 画 pncJunction polygon；在 Inspector 添加 passage group/passage，添加 lane/signal/stop/yield 引用 | 多边形出现；引用列表可选可删；导出 proto 包含 passage 结构                                              |
| TC-ELEM-04 画 ParkingSpace          | FR-04-14            | 画 parkingSpace；Inspector 修改 heading                                                           | 车位多边形出现；heading 保存并在重新选中后保留                                                          |
| TC-ELEM-05 画 Crosswalk             | FR-04-15            | 画 crosswalk                                                                                      | 多边形出现；overlap 可派生；Inspector 只读字段显示                                                      |
| TC-ELEM-06 画 Signal                | FR-04-16            | 画 signal（line）；检查 Inspector subsignals/sign info                                            | signal 出现；boundary/stop line 结构生成；可编辑 type/子信号；导出合法                                  |
| TC-ELEM-07 画 StopSign              | FR-04-17            | 画 stopSign                                                                                       | 出现可选中；type 可编辑；stop lines/overlaps 显示                                                       |
| TC-ELEM-08 画 YieldSign             | FR-04-18            | 画 yieldSign                                                                                      | 出现并可编辑/删除；overlap 派生                                                                         |
| TC-ELEM-09 画 SpeedBump             | FR-04-19            | 画 speedBump                                                                                      | 出现并可编辑/删除；overlap 派生                                                                         |
| TC-ELEM-10 画 ClearArea             | FR-04-20            | 画 clearArea                                                                                      | 多边形出现并可编辑/删除；overlap 派生                                                                   |
| TC-ELEM-11 画 BarrierGate           | FR-04-21            | 画 barrierGate                                                                                    | 出现；type/stop lines 显示；可删除                                                                      |
| TC-ELEM-12 画 Area                  | FR-04-22            | 画 area；编辑 type/name                                                                           | area 出现；type/name 写回并导出保留                                                                     |
| TC-ELEM-13 Road 创建                | FR-04-23            | Layers 点 New Road；检查 RoadForm                                                                 | 空 road/section 出现并选中；RoadForm 显示 section 数/total lanes/junction                               |
| TC-ELEM-14 Road section + lane      | FR-04-23 / FR-06-07 | 建 road；建 lane；把 lane 拖入 road section；检查 RoadForm/导出                                   | lane 归属 section；road boundary 生成；导出 road boundary 结构非空                                      |
| TC-ELEM-15 Road Add/Remove section  | FR-04-23            | RoadForm 添加 section；对空 section 点 Remove                                                     | 空 section 增加/删除；非空 section 不可直接 Remove（按当前设计）                                        |
| TC-ELEM-16 RSU 创建与归属           | FR-04-24            | Layers New RSU；拖入 junction                                                                     | RSU 出现并可归属 junction；只读表单正确                                                                 |
| TC-ELEM-17 Overlap 自动派生         | FR-04-25            | 画/移动 lane 与另一实体产生相交                                                                   | overlap 出现在 Outline/树/Inspector（按派生规则）；不显示手动创建入口                                   |
| TC-ELEM-18 草图隔离                 | FR-04-26            | 画临时 polyline/rect 后导出                                                                       | 导出文件不包含草图/非 Apollo 实体；撤销后仍正常                                                         |
| TC-ELEM-19 锁定层绘制               | FR-05-13 / FR-04    | 锁定 lane 层后尝试画 lane/改属性                                                                  | 绘制/字段被禁止或锁定提示；解锁后恢复                                                                   |
| TC-ELEM-20 Signal 模板与官方对齐    | FR-04-16 / FR-07-07 | 画 signal（2 点 stop line）；改 type；检查 boundary/subsignals                                    | boundary 4 点竖矩形、宽边平行 stop line、尺寸/高度按 type；子灯 `Subsignal_sub_N`、UNKNOWN、无 location |
| TC-ELEM-21 Stop line 增删           | FR-04-16 / FR-07-07 | 在 signal Inspector 连续添加 stop line，删除中间一条                                              | 新 stop line 为 2 点直线并沿方向错开；删除后列表/渲染更新；模板派生几何同步                             |
| TC-ELEM-22 多边形闭合约定           | FR-04-27            | 分别画 junction、parkingSpace、crosswalk 并检查导出                                               | junction/crosswalk 闭合（首=尾）；parkingSpace 开放 4 点；无退化几何                                    |
| TC-ELEM-23 数值几何点表             | FR-04-28 / FR-07-17 | 在 lane / junction / stopSign Inspector 改点坐标、增删点                                          | 地图几何同步更新；闭合环不重复闭合点；min points 限制；一次编辑可 Undo                                  |
| TC-ELEM-24 新建 lane 默认与段元数据 | FR-04-09            | 画一条 lane 并检查边界类型与导出 curve segment                                                    | 默认 `SOLID_WHITE`；segment 的 `s/start_position/heading/length` 与几何一致                             |

---

## F. 编辑、吸附与交互（FR-05）

| 用例                            | 对应                | 步骤                                                                              | 预期结果                                                                                                    |
| ------------------------------- | ------------------- | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| TC-EDIT-01 选中/取消            | FR-05-01            | 点击实体；点击空白；点击 Layers 节点                                              | 选中高亮/Inspector 同步；空白取消；树点击聚焦地图                                                           |
| TC-EDIT-02 顶点拖拽             | FR-05-02            | 选中 line/polygon，拖控制点                                                       | 几何更新；length/boundary/samples 更新；一次拖拽可 Undo                                                     |
| TC-EDIT-03 无操作拖拽           | FR-05-02            | 拖非法/越界索引或原点小移动低于阈值                                               | 不产生无意义变更；不破坏原引用/历史                                                                         |
| TC-EDIT-04 整体移动             | FR-05-03            | 拖实体内部/整体手柄                                                               | 坐标整体平移；其他实体不变；可 Undo                                                                         |
| TC-EDIT-05 Bezier 手柄/尖角平滑 | FR-05-04            | 改 Bezier 控制点/切换尖角平滑                                                     | 曲线形状相应变化；无异常 NaN/断线                                                                           |
| TC-EDIT-06 RotatedRect 旋转缩放 | FR-05-05            | 拖旋转手柄/角点                                                                   | polygon/heading 同步；Inspector parking heading 正确                                                        |
| TC-EDIT-07 Snap 开/关           | FR-05-06            | 打开 Snap 拖点到附近顶点/边；关闭再试                                             | 吸附时点落目标；半径可设置；关闭后自由落点                                                                  |
| TC-EDIT-08 Grid 开/关           | FR-05-07            | 点击 StatusBar/⌘G 切换                                                            | 网格显示/隐藏；状态同步；不影响实体数据                                                                     |
| TC-EDIT-09 Connect Lanes        | FR-05-08            | 进入 Connect Lanes 模式，连接两条 lane 端点                                       | 连接结果/产物清晰；topology successor/predecessor 更新；可退出/Undo                                         |
| TC-EDIT-10 Boundary Brush       | FR-05-09            | 进入 Brush 模式，在 lane 边缘刷写边界                                             | boundaryType 更新；Inspector/渲染/导出反映；可 Undo                                                         |
| TC-EDIT-11 删除与级联           | FR-05-10            | 删除有引用的 lane/junction/road                                                   | 实体删除；相关 topology/overlap/road section 引用清理；相关 road boundary 更新                              |
| TC-EDIT-12 Copy/Paste           | FR-05-11            | 选中实体 ⌘C，⌘V                                                                   | 粘贴副本出现并选中；ID/内部引用合理；原实体不变                                                             |
| TC-EDIT-13 Undo/Redo            | FR-05-12            | 连续做 3 次编辑，⌘Z 三次，⇧⌘Z 三次                                                | 状态逐步回退/前进；派生字段与实体一致                                                                       |
| TC-EDIT-14 历史深度             | FR-05-12 / FR-11-02 | 设置较小 historyLimit，执行多次编辑后 Undo                                        | 仅保留限制内历史；不会崩溃                                                                                  |
| TC-EDIT-15 层可见性/锁定        | FR-05-13            | 切换 group eye/lock；尝试点击/编辑/删除                                           | 隐藏层不可见；锁定层不可编辑/拖拽/删除；状态图标正确                                                        |
| TC-EDIT-16 Reparent 拖拽        | FR-05-14            | 将 lane 拖到 junction、road section、未归属组；将 road/junction/rsu 拖到 junction | 合法目标归属更新；非法目标/锁定目标拒绝；树/派生字段刷新                                                    |
| TC-EDIT-17 快捷键上下文         | FR-05-15 / FR-13-06 | 聚焦输入框按 H/C/P 等；在画布按快捷键                                             | 输入框不误触全局快捷键；画布快捷键正确；Esc/Enter 符合当前状态                                              |
| TC-EDIT-18 模式/状态同步        | FR-05-16            | 切换选择/拖拽/绘制/取消，观察 StatusBar 与光标                                    | 编辑器状态标签/光标/选择高亮一致；无残留 FSM 状态                                                           |
| TC-EDIT-19 实体 ID 改名         | FR-05-18 / FR-07-16 | 选 lane/signal 在 Inspector 改 ID；输入空/冲突 ID；撤销                           | 成功时 key 与拓扑/road/overlap/PNC 引用迁移，选中跟随；派生 overlap 仅规范 id 改名；失败报错不改；一次 undo |
| TC-EDIT-20 数值点编辑管线       | FR-05-18 / FR-04-28 | 用数值表把 lane 顶点改成与画布拖拽相同目标                                        | 结果与画布一致；boundary/samples/topology/overlap/road boundary 同步；无残留                                |
| TC-EDIT-21 几何保真             | FR-05-02 / FR-06-02 | 编辑官方 lane（如 Junction_V1.0）宽度与顶点                                       | 逐点宽度剖面按比例缩放；镜像侧/2 点直边/`virtual`/多段 boundaryType 保留；`turn` 不被重推断                 |
| TC-EDIT-22 Signal 整体移动      | FR-04-16 / FR-05-03 | 拖拽官方 signal（自定义 boundary）整体移动；再拖模板新建 signal                   | 自定义 boundary 与子灯 location 刚性平移；模板派生 boundary 在 stop line 新位置重建                         |

---

## G. 拓扑、派生与 Overlap（FR-06）

| 用例                             | 对应                   | 步骤                                                                                  | 预期结果                                                                                          |
| -------------------------------- | ---------------------- | ------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------- |
| TC-DERIVE-01 Lane 派生           | FR-06-01/02            | 新建/编辑 lane 顶点/改左右宽度                                                        | length、turn、boundaryType、boundary curve/samples 更新；变宽 lane 宽度正确                       |
| TC-DERIVE-02 变宽边界            | FR-06-02               | 手工设置 lane sample 宽度差异后编辑几何                                               | 左右边界按各点宽度偏移；无 NaN/自交异常（合理范围）                                               |
| TC-DERIVE-03 Topology 派生       | FR-06-03               | 画两条端点相接/并行 lane，移动端点/连接                                               | predecessor/successor、neighbors、selfReverse、junctionId 按规则更新                              |
| TC-DERIVE-04 Junction 归属       | FR-06-03               | 将 lane 移入/移出 junction 或修改 junction polygon                                    | lane.junctionId 更新；拖走 junction 后旧 lane 关系清理                                            |
| TC-DERIVE-05 Junction stitching  | FR-06-04               | 构造路口连接 lane 并运行连接/拓扑刷新                                                 | 端点/连接符合缝合规则；不破坏分叉/不产生错误连接                                                  |
| TC-DERIVE-06 Overlap 增删        | FR-06-05               | 移动/删除与其他实体相交的实体                                                         | overlap 自动新增/移除；Inspector Object/Regions 更新                                              |
| TC-DERIVE-07 Overlap Pin         | FR-06-06               | 选中 lane×lane overlap，Pin isMerge/Region；再改几何                                  | 被 pin 的字段不覆盖；Release 后可重新派生                                                         |
| TC-DERIVE-08 Road boundary       | FR-06-07               | 新建 road + section，拖 2 条相邻 lane；改 lane/删除 lane                              | road boundary 由 lane corridor 并集生成并随变化更新；空 section 无边界                            |
| TC-DERIVE-09 用户覆盖锁          | FR-06-08               | 在 Inspector 修改 lane boundaryType/width/字段后再编辑几何                            | 被用户覆盖字段保持；其他派生字段仍更新                                                            |
| TC-DERIVE-10 工具箱重算          | FR-06-09 / FR-10-03/04 | 点击“重算派生字段”“重算 Overlap”                                                      | 显示 busy；完成后结果提示；数据被重算；可 Undo 或不破坏历史（按实现）                             |
| TC-DERIVE-11 官方导入保留        | FR-06-10 / FR-03-05    | 导入 `sunnyvale_loop` 后立即导出对比；再编辑一条 lane 观察局部变化                    | 导入导出不整体重写官方 topology/overlap；局部编辑后仅相关变化；不崩溃                             |
| TC-DERIVE-12 官方 reconcile 幂等 | FR-06-11 / FR-06-10    | 导入 `apollo_virtual_map`/`borregas_ave`/`Xh_2026_contest` 后连续两次全量重算 Overlap | 第一次保留全部存活官方 overlap 的 ID/objects/region；第二次零变更；非 lane pair 保留              |
| TC-DERIVE-13 parking/signal 对   | FR-06-11               | 导入 `ParkingLot_V1.0` / `Junction_V1.0` 后重算 Overlap；再改一条 lane 属性           | ParkingLot 60 对、Junction signal 对保留；改属性不丢 overlap                                      |
| TC-DERIVE-14 非 lane pair        | FR-06-11               | 导入 `apollo_virtual_map`/`borregas_ave` 后重算 Overlap                               | junction×signal、crosswalk×junction、junction×stopSign 保留且可重派                               |
| TC-DERIVE-15 拓扑钉住/覆盖持久化 | FR-05-19 / FR-06-08    | 导入 `Xh_2026_contest`，编辑 lane 顶点/属性；再手改 lane 拓扑字段并导出→导入          | 导入拓扑（`junction_id: null`、单侧 neighbor）不被改写；手改字段打覆盖标记并随 `editor_meta` 往返 |
| TC-DERIVE-16 属性编辑零副作用    | FR-05-17               | 只改一条官方 lane 的 speed_limit/turn/type                                            | 其它 lane 邻居、overlap 集合、road boundary 全部不变；实体数不变                                  |
| TC-DERIVE-17 道路边界结构        | FR-06-07               | 把两条相邻 lane 拖入 road section 并编辑 lane                                         | road boundary 生成 LEFT_BOUNDARY + RIGHT_BOUNDARY 两条 edge，curve 取最外侧 lane 边界             |

---

## H. Inspector（FR-07）

| 用例                                    | 对应              | 步骤                                                                                                                        | 预期结果                                                           |
| --------------------------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------ |
| TC-INS-01 表单切换                      | FR-07-01          | 依次选 lane/road/junction/pnc/signal/stop/area/barrier/parking/overlap/crosswalk                                            | 每个类型显示对应表单；草图/未知显示 DrawingForm；无旧值残留        |
| TC-INS-02 控件类型                      | FR-07-02          | 检查各表单 number/select/text/readonly/reference 控件                                                                       | 输入/选择/只读展示符合预期；非法数字被校验阻止                     |
| TC-INS-03 Lane 字段读写                 | FR-07-03          | 修改 lane type/turn/direction/speedLimit(m/s/km/h)/左右 width/boundary；再检查只读 ID/Length/Virtual/Junction/拓扑/Overlaps | 写回生效；km/h 与 m/s 互转正确；width 刷新边界；只读项反映最新派生 |
| TC-INS-04 Road 表单                     | FR-07-04          | 修改 road type；添加 section；按 TC-ELEM-15 删除空 section                                                                  | type 保存；Sections/Total Lanes 计数正确；空 section 删除正确      |
| TC-INS-05 Junction 表单                 | FR-07-05          | 修改 junction type                                                                                                          | type 写回并重新选中保留；overlaps 计数正确                         |
| TC-INS-06 PNCJunction 表单              | FR-07-06          | 添加/删除 passage group；在组内添加/删除 passage 与 lane/signal/stop/yield 引用                                             | 树/表单更新；重复/无效引用不产生；导出结构保留                     |
| TC-INS-07 Signal 表单                   | FR-07-07          | 修改 signal type；新增/删除 subsignal；修改 sign info                                                                       | 修改保存；subsignal 列表/stop lines/overlaps 正确                  |
| TC-INS-08 StopSign/Area/Barrier/Parking | FR-07-08/09/10/11 | 各自修改 type/name/heading 并重新选中                                                                                       | 值持久化；heading 限制 -180..180                                   |
| TC-INS-09 只读实体                      | FR-07-12          | 选中 crosswalk/speedBump/yield/clearArea/RSU                                                                                | 显示只读属性；无编辑控件误启用                                     |
| TC-INS-10 Overlap 表单                  | FR-07-13          | 选中 overlap，检查 participants、lane×lane semantics、region overlaps；pin/release                                          | 参与者/区域显示正确；pin 后数值冻结并在后续几何变化中保持          |
| TC-INS-11 校验失败                      | FR-07-14          | 在 number 输入非法/超范围/空，再失焦/提交                                                                                   | 表单显示校验错误；store 实体不写入非法值                           |
| TC-INS-12 锁定禁用                      | FR-07-15          | 锁定实体所在 layer 后选中实体                                                                                               | 表单整体禁用/透明度变化；title/提示显示锁定                        |
| TC-INS-13 Lane 边界/拓扑字段            | FR-07-03          | 修改 L/R Virtual、L/R Boundary Entries JSON、Junction、pred/succ/neighbor/selfReverse                                       | 值写回并持久化；非法 JSON 不写入；几何编辑后手改拓扑不被覆盖       |
| TC-INS-14 实体 ID 行                    | FR-07-16          | 在 lane/signal/road 等表单编辑 ID                                                                                           | 可编辑行显示当前 ID；提交后选中跟随；overlap 仍只读                |
| TC-INS-15 数值点表                      | FR-07-17          | 检查 lane/polygon/line 实体表单的几何点表                                                                                   | 显示当前点；可增删/修改；闭合环按类型显示 distinct 顶点            |

---

## I. Layers / Outline / Search（FR-08）

| 用例                       | 对应     | 步骤                                    | 预期结果                                                          |
| -------------------------- | -------- | --------------------------------------- | ----------------------------------------------------------------- |
| TC-TREE-01 树结构          | FR-08-01 | 导入 sunnyvale_loop，展开 Layers        | junction/road/section/lane/rsu 及分组层级正确；计数/图标/颜色正确 |
| TC-TREE-02 选中聚焦        | FR-08-02 | 点击树节点                              | 对应实体选中；地图视野聚焦/高亮                                   |
| TC-TREE-03 组显隐/锁定     | FR-08-03 | 切换组 eye/lock                         | 地图隐藏/显示；锁定禁止编辑；图标状态变化                         |
| TC-TREE-04 实体操作        | FR-08-04 | 悬停实体节点点 Detach / Delete          | Detach 更新归属；Delete 删除并刷新树；锁定禁用                    |
| TC-TREE-05 拖拽校验        | FR-08-05 | 拖到合法/非法/锁定目标                  | 合法成功；非法/锁定显示禁止提示且不改数据                         |
| TC-TREE-06 新建 Road/RSU   | FR-08-06 | 点击 New Road/New RSU；锁定层时再点     | 新实体创建并选中；锁定层按钮禁用/提示                             |
| TC-OUTLINE-01 统计         | FR-08-07 | 空地图/导入地图/画草图                  | 地图/草图/检查统计正确；空状态显示正确                            |
| TC-OUTLINE-02 结构检查     | FR-08-08 | 构造未归属 lane 与失效 junction 引用    | 计数正确显示警告；修复后显示通过                                  |
| TC-SEARCH-01 搜索与选择    | FR-08-09 | 搜索 `lane`、具体 id 子串、无匹配串     | 即时过滤；匹配数/结果正确；点击选中并聚焦；无结果提示             |
| TC-SEARCH-02 状态保持/聚焦 | FR-08-10 | 输入 query 切换 tab 再切回；打开 Search | query 保留；搜索框自动聚焦                                        |

---

## J. Scenario 与 Timeline（FR-09）

| 用例                          | 对应     | 步骤                                                                                                                                                                                               | 预期结果                                                                                                                                                                                                                           |
| ----------------------------- | -------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-SCEN-01 隐式文档与新建场景 | FR-09-01 | 进入场景模式观察隐式文档；File → New Scenario → 选 openscenario/classic → Create（缺投影时选投影）                                                                                                 | 进入场景模式自动出现 `untitled-openscenario.json`（未修改，计数 0 0），场景工具可用（无空场景禁用提示）；新建对话框可选格式；新建后替换为空白文档并标记未保存、切到场景阶段并提示成功；有未保存改动时弹确认；取消对话框/投影不创建 |
| TC-SCEN-02 加载场景           | FR-09-02 | File → Open Scenario，单选选择 JSON 或 `.xosc`/`.xml` 文件（首次缺投影先选投影）；另测窗口拖放场景文件                                                                                             | 选择器为单选；成功替换当前场景、切到场景阶段并提示诊断数量；失败保留原场景并给出原因；取消选择器/投影不切阶段不提示；拖放 `.json`/`.xosc`/`.xml` 按场景加载                                                                        |
| TC-SCEN-03 概览与关闭         | FR-09-03 | 加载场景查看概览；点 Close scenario                                                                                                                                                                | 侧栏无 Open/New/Export/格式选择/Import map 按钮；显示参考地图、标题/文件名/障碍物/红绿灯/来源/未保存标记；关闭有改动场景先确认；关闭后切回绘图阶段并隐藏 Scenarios 侧栏，再进场景模式得到新的干净未命名场景                        |
| TC-SCEN-04 文档对话框         | FR-09-04 | 点击"编辑文档"打开对话框；切换 表单/JSON 模式                                                                                                                                                      | 宽幅对话框显示 raw 文档；表单与 JSON 模式可切换；Esc/关闭返回场景面板                                                                                                                                                              |
| TC-SCEN-05 文档编辑器         | FR-09-05 | 在文档树中修改嵌套 object/array/oneOf/enum/boolean/number/string；搜索/展开折叠；原始 JSON 修改并应用                                                                                              | 路径写回 raw；稳定 key 不跳行；负数/小数输入正常；oneOf 切换保留公共字段；搜索过滤正确；原始 JSON 错误提示/应用生效；校验更新                                                                                                      |
| TC-SCEN-05b 扩展块/评分区块   | FR-09-05 | 在空白场景一键添加 `intelligentObstacleConfig`、`realisticPerceptionConfig`、`dynamicTrafficFlowConfig`；添加 spawnPoint；选择评分配置并添加/删除 deselectDefaultMetric                            | 三个扩展块按语料默认值补齐；spawnPoint 可增删改 15 字段；评分基础配置有候选列表，指标可增删并含 Checkpoint 快捷项                                                                                                                  |
| TC-SCEN-06 保存/导出场景      | FR-09-06 | File → Export Scenario、命令面板、场景模式 `⌘S`；无当前场景时验证                                                                                                                                  | 下载/保存成功并提示 `Exported current scenario and map`；无当前场景显示不可保存提示；未保存圆点/状态栏 unsaved 在导出后清除                                                                                                        |
| TC-SCEN-07 场景表单           | FR-09-07 | 编辑 Ego/Obstacle/TrafficLight 表单与 events/points                                                                                                                                                | 表单与 raw 文档双向一致；触发/动作字段保存                                                                                                                                                                                         |
| TC-SCEN-07b 事件高级字段      | FR-09-07 | 新建 relativeDistance 事件（观察默认参照）；添加 relativeTargetSpeed 动作（factor/delta + entityRef）；改 triggeringEntities rule/refs、条件 name/edge/delay、action name；加载 68807 场景检查事件 | 默认参照 Ego；所有引用下拉含 Ego + 全部实体；relativeTargetSpeed 可编辑并生效；条件元数据/触发实体写回 raw 且 round-trip 无损                                                                                                      |
| TC-SCEN-07c 障碍物身份/类别   | FR-09-07 | 改障碍物 name 为 `9259`（或 69d 的 name≠id）、改 apolloId、改 kind/category（含 miscObject）、移动/旋转障碍物、删除有 storyboard 引用的障碍物                                                      | 改名同步 private/actor/event 引用；重名/空名/重复 id 拒绝；miscObject 保留类别与尺寸；轨迹随位姿同步；删除清理 maneuverGroup 与引用事件                                                                                            |
| TC-SCEN-07d 场景参考地图绑定  | FR-09-12 | 加载 `Xh_2026_contest` 后新建场景；导入 `67d939…` 场景；切换已加载地图                                                                                                                             | 新场景自动带 `modules/map/data/<name>`（有 mapId 时一并写入）；侧栏显示声明地图与 match/mismatch/notLoaded；渲染投影优先已加载地图 CRS                                                                                             |
| TC-SCEN-07e 引用完整性校验    | FR-09-13 | 加载 8930 场景；手工制造悬空 entityRef、重名实体、空 polyline.vertices                                                                                                                             | 8930 出现 end≠末航点 warning；悬空引用/空顶点 warning；重名 error；正常语料 0 diagnostics；不阻断编辑/导出                                                                                                                         |
| TC-SCEN-07f 回放路由/避障     | FR-09-14 | 加载 69d 7c、8930、68807、6a31 12d/e、892e 与对应地图播放                                                                                                                                          | 69d 经 U-turn 车道路由；8930 到 `end`；68807 起点朝向保持且事件触发；6a31 绕锥桶且屏障车不吸附车道；892e 左转沿车道                                                                                                                |
| TC-SCEN-08 时间轴轨道         | FR-09-08 | 场景模式打开 Timeline                                                                                                                                                                              | Ego/Obstacle/TrafficLight 轨道生成；关键帧时刻/标签与文档一致                                                                                                                                                                      |
| TC-SCEN-09 播放控制           | FR-09-09 | 点步进、播放、暂停、停止、切换速度                                                                                                                                                                 | 时间/playhead 同步推进；速度变化生效；停止归零；无每帧整树明显卡顿                                                                                                                                                                 |
| TC-SCEN-10 xosc + OpenDRIVE   | FR-09-10 | 先加载 `.xodr` 地图，再加载引用它的 `.xosc`                                                                                                                                                        | resolver 接入；道路/车道位置解析成功或给出明确诊断；不崩溃                                                                                                                                                                         |
| TC-SCEN-11 场景地图图层       | FR-09-11 | 加载含 ego/obstacle/traffic light 的场景，在地图与时间轴播放                                                                                                                                       | 地图按当前时间显示/移动对应实体；停止后状态合理                                                                                                                                                                                    |

---

## K. Toolbox（FR-10）

| 用例                    | 对应     | 步骤                                     | 预期结果                                               |
| ----------------------- | -------- | ---------------------------------------- | ------------------------------------------------------ |
| TC-TOOL-01 统计         | FR-10-01 | 打开 Toolbox，导入/编辑实体              | Entity/Curve/Point 统计随实体变化                      |
| TC-TOOL-02 道路下采样   | FR-10-02 | 设置容差 0.25/非法值，点击应用；观察结果 | 非法值按钮禁用；有效执行成功提示/统计；可 Undo；无崩溃 |
| TC-TOOL-03 重算派生     | FR-10-03 | 点击“重算派生字段”                       | 进入处理中并禁用按钮；完成结果提示；派生字段更新       |
| TC-TOOL-04 重算 Overlap | FR-10-04 | 点击“重算 Overlap”                       | 异步执行、按钮禁用/处理中；完成提示；overlap 更新      |
| TC-TOOL-05 结果样式     | FR-10-05 | 触发成功/警告/错误结果                   | 结果条 tone 颜色、图标、标题/详情符合样式              |

---

## L. Settings 与持久化（FR-11）

| 用例                     | 对应     | 步骤                                                                                              | 预期结果                                                        |
| ------------------------ | -------- | ------------------------------------------------------------------------------------------------- | --------------------------------------------------------------- |
| TC-SET-01 设置模态       | FR-11-01 | 打开 Settings；切换四个 tab；Esc/关闭                                                             | 弹窗打开；tab 内容正确；关闭恢复                                |
| TC-SET-02 General        | FR-11-02 | 修改 history limit；点 Reset Layout                                                               | 值更新并持久化；重置布局清除布局并重载                          |
| TC-SET-03 Map            | FR-11-03 | 修改初始 lng/lat/zoom、grid/snap 默认；重启/刷新                                                  | 新初始视口/默认开关生效；值持久化                               |
| TC-SET-04 Editing 字段   | FR-11-04 | 修改 half width、speed km/h、boundary type、snap radius、click threshold、hit padding、hit radius | 每个字段范围限制生效并保存；单位换算正确；后续绘制/交互采用新值 |
| TC-SET-05 Rendering 字段 | FR-11-05 | 修改 arrow size/spacing/opacity、fill/edge/center 样式                                            | 地图渲染即时变化；刷新后保留；范围限制正确                      |
| TC-SET-06 Registry 渲染  | FR-11-06 | 检查 General/Map/Editing/Rendering 通过 registry 生成；修改代码注册项（开发检查）                 | 新增项无需重写页面；测试/SSR 不报错                             |
| TC-SET-07 持久化恢复     | FR-11-07 | 修改多项设置与布局，刷新/重启                                                                     | 保存项恢复；需重启项按提示在重启后生效                          |
| TC-SET-08 设置不影响数据 | FR-11-08 | 修改渲染/编辑设置，检查实体与 undo 历史                                                           | 实体数据/历史不被破坏（Reset Layout 除外）                      |

---

## M. 导出（FR-12）

| 用例                            | 对应                 | 步骤                                                                            | 预期结果                                                                                   |
| ------------------------------- | -------------------- | ------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| TC-EXP-01 base bin              | FR-12-01/06          | 导入官方地图→Export (bin)                                                       | 下载成功；重新导入/解码成功；保真字段不丢失                                                |
| TC-EXP-02 base txt              | FR-12-02             | Export (txt)                                                                    | 下载成功；文本可读；解码后结构等价                                                         |
| TC-EXP-03 sim_map bin           | FR-12-03/11          | 导出 sim_map                                                                    | 文件名 `sim_map.bin`；可解码为 Map；lane samples 清空/曲线降采样；header 保留              |
| TC-EXP-04 routing_map bin       | FR-12-04/12/13       | 导出 routing_map                                                                | 文件名 `routing_map.bin`；可解码为 Graph；node/edge 非空；header version/district 写入     |
| TC-EXP-05 header patch          | FR-12-05 / TC-DOC-07 | 编辑 header 后导出各类产物                                                      | header 文本字段被写入/清空；projection/bounds 保持                                         |
| TC-EXP-06 无内容导出            | FR-12-09             | 空地图（无实体、无 info）执行导出                                               | 提示 Nothing to export；无文件下载/无崩溃                                                  |
| TC-EXP-07 新建地图投影          | FR-12-09 / TC-DOC-02 | 画一个元素后导出，取消/选择投影                                                 | 取消不导出；选择后成功并记住 created 文档                                                  |
| TC-EXP-08 导出任务/错误         | FR-12-07             | 导出大图观察进度；模拟失败（无效投影/损坏图）                                   | 任务浮层阶段/进度可见；失败显示 Export failed 并结束任务                                   |
| TC-EXP-09 文件名策略            | FR-12-08             | 导出 base/sim/routing                                                           | base 带时间戳；sim/routing 固定名                                                          |
| TC-EXP-10 文本导出边界          | FR-12-14             | 通过应用层 API 调用 `exportApolloRoutingText`；检查菜单入口；尝试 sim text 入口 | routing text 输出可解码 Graph；菜单/命令面板暂未暴露 routing/sim text 入口；无静默错误文件 |
| TC-EXP-11 local-ENU header 保真 | FR-12-05 / FR-02-11  | 导入无 projection 本地米制图，直接导出 bin 与 txt；切换投影后再导出             | 直接导出保持无 projection/bounds；切换投影后写入 projection 与重算 bounds                  |

---

## N. 动作、菜单、命令面板与快捷键（FR-13）

| 用例               | 对应           | 步骤                                                                                         | 预期结果                                                                                                                                                                                                |
| ------------------ | -------------- | -------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| TC-ACT-01 菜单条目 | FR-13-02/03/04 | 逐个打开 File/Edit/View/About；分别在绘图/场景阶段验证 File；另测 New/Open Scenario 取消路径 | 条目、顺序、分隔线、快捷键显示与注册一致；File 按阶段过滤（地图导出 vs 场景导出，`⌘S` 随阶段切换）；New/Open Scenario 成功后从绘图阶段切入场景阶段并聚焦 Scenarios 面板；取消对话框/选择器/投影不切阶段 |
| TC-ACT-02 动作执行 | FR-13-01       | 从菜单/工具栏/命令面板触发 import/export/undo/copy/paste/delete/settings/about               | 动作分发到对应 handler；无未处理 action                                                                                                                                                                 |
| TC-ACT-03 快捷键   | FR-13-05/06    | 依次按 H/C/V/P/B/A/R/G/⌘S/⇧⌘S/⌘Z/⇧⌘Z/⌘C/⌘V/Delete/⌘G/⌘K/⌘,                                   | 行为与快捷键表一致；输入框聚焦不误触；平台修饰键正确显示                                                                                                                                                |
| TC-ACT-04 命令面板 | FR-13-07       | ⌘K 打开，搜索 `Export`、`Snap`、`Undo`；观察 toggle 与快捷键；回车                           | 过滤/分组/排序正确；toggle 显示 ✓；回车执行并关闭                                                                                                                                                       |
| TC-ACT-05 可访问性 | FR-13-08       | 用键盘操作菜单/对话框/表单；检查 aria-label/role                                             | Tab/Enter/Esc 可操作；dialog 原生行为正确；关键控件有名称                                                                                                                                               |
| TC-ACT-06 模式过滤 | FR-13-09       | 切换 drawing/scene 后打开菜单与命令面板                                                      | 不适用动作隐藏/过滤；适用动作可执行                                                                                                                                                                     |

---

## O. 桌面端与许可（FR-14）

| 用例                            | 对应                | 步骤                                                                | 预期结果                                                                   |
| ------------------------------- | ------------------- | ------------------------------------------------------------------- | -------------------------------------------------------------------------- |
| TC-LIC-01 Electron 窗口         | FR-14-01            | 启动 Electron；拖动/最小化/最大化/关闭窗口                          | 窗口可操作；StatusBar 显示平台/window 状态；无白屏                         |
| TC-LIC-02 导入导出平台差异      | FR-14-02 / FR-14-10 | Web 与 Electron 分别导入/导出                                       | 均能完成；文件选择/下载方式符合平台；数据一致                              |
| TC-LIC-03 trial 状态            | FR-14-03/04         | 在未激活/试用环境启动；查 Banner                                    | 剩余 >3 天时 Banner 隐藏；≤3 天显示剩余天数/提示；编辑不受限（按试用策略） |
| TC-LIC-04 过期/只读             | FR-14-03/04/06      | 使用过期/无效/篡改/异机许可状态（测试工具/模拟）                    | Banner 显示对应文案；编辑入口/表单/快捷键被禁止；只读仍可浏览              |
| TC-LIC-05 激活成功/失败         | FR-14-05/07         | 打开 ActivationDialog，复制机器码；输入有效/无效 token 提交         | 机器码复制有反馈；有效激活关闭并状态变 activated；无效显示错误且不关闭     |
| TC-LIC-06 永久/续期显示         | FR-14-03/04         | 永久许可/临期激活状态                                               | 永久不显示到期天数；≤14 天显示 Manage license/临期提示                     |
| TC-LIC-07 hardening/离线 + 帮助 | FR-14-08/09         | 按 `npm run verify:electron-hardening` 或脚本流程验证；断网打开帮助 | hardening verify 通过；离线文档可打开；篡改可检出（按脚本能力）            |
| TC-LIC-08 跨平台                | FR-14-01 / FR-15-07 | macOS 构建/启动（如环境允许）                                       | 桌面启动与基本操作无阻塞                                                   |

---

## P. 非功能与性能（FR-15）

| 用例                      | 对应     | 步骤                                                          | 预期结果                                              |
| ------------------------- | -------- | ------------------------------------------------------------- | ----------------------------------------------------- |
| TC-NFR-01 大图导入性能    | FR-15-01 | 导入 `sunnyvale_big_loop`，记录加载时间/UI 响应               | 进度可见；主线程不长期冻结；内存不异常增长            |
| TC-NFR-02 大图编辑响应    | FR-15-01 | 在大图选中/拖动 lane、切换树/搜索                             | 交互无明显卡顿；增量更新生效；无全图重算卡死          |
| TC-NFR-03 round-trip      | FR-15-02 | 官方 6 张图经 import→export decode 比对                       | 字段路径保真/无值不一致；跨类型 ID 正确；输出可再解码 |
| TC-NFR-04 错误隔离        | FR-15-04 | 损坏导入/失败导出/不合法 xodr/xosc                            | 错误提示明确；应用不崩溃；可继续操作                  |
| TC-NFR-05 撤销派生一致性  | FR-15-05 | 编辑/删除/repaint/overlap 后 Undo/Redo                        | 实体与派生数据一致；无残留 stale overlap/boundary     |
| TC-NFR-06 测试与边界 lint | FR-15-06 | 运行 `pnpm typecheck`、`pnpm test`、架构 ESLint（若环境允许） | 通过；无新增 lint 边界错误                            |
| TC-NFR-07 离线            | FR-15-08 | 断网后启动 Web/Electron 和本地功能                            | 编辑器/导入导出/帮助不需外网；仅缺网络能力不可用      |
| TC-NFR-08 持久化安全      | FR-15-09 | 刷新后检查设置/布局/许可；检查导出/日志                       | 恢复正确；激活码/密钥不出现在日志/导出中              |

---

## Q. 验收结果记录表

| 用例 ID | 日期 | 环境           | 结果           | 现象/缺陷 | 证据（截图/日志/文件） |
| ------- | ---- | -------------- | -------------- | --------- | ---------------------- |
|         |      | Web / Electron | 通过/失败/阻塞 |           |                        |
|         |      |                |                |           |                        |

---

## R. 反推：功能够不够 / UI 够不够

### R.1 已具备的核心闭环

- **导入 → 浏览 → 选择/检查 → 编辑/派生 → 导出**：Apollo base_map bin/txt 导入导出、官方字段保真、官方 topology/overlap 保留、增量派生。
- **地图要素制作**：lane（含 boundary/samples 派生）、junction、PNC junction、signal、stop/yield、speed bump、clear area、crosswalk、parking space、area、barrier gate、road/section（LayerTree 创建 + lane 归入 + boundary 派生）、RSU。
- **编辑能力**：顶点/手柄/整体拖拽、Bezier/Arc/Rect/Polygon/CatmullRom、吸附、连接、边界刷、复制粘贴、删除、Undo/Redo、层锁定/显隐。
- **属性面板**：覆盖官方语料实体类型；lane 字段完整、PNC passage 可编辑、overlap pin、road section 管理。
- **工作台**：菜单、ToolStrip、Activity Bar、Dockview、Outline、Layers、Search、Toolbox、Settings、Command Palette、StatusBar、任务进度。
- **场景**：JSON/xosc 加载/新建/导出、结构文档编辑器、诊断、时间轴回放。
- **导出闭环**：base_map / sim_map / routing_map，header patch、官方地图验收测试。

### R.2 UI / 功能缺口（判断“是否足够”）

> 新资产审计后的已修复项（local-ENU、实体 ID、数值点、拓扑编辑、virtual/多段边界、signal 模板、overlap 保真、场景事件/实体/扩展块/回放）见 [2026-12-25 新资产能力审计](../../audits/2026-12-25-new-assets-capability-audit.md)。下表为剩余缺口。

| 优先级 | 缺口                                                                                                                                         | 用户影响                              | 建议                                                                          |
| ------ | -------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------- | ----------------------------------------------------------------------------- |
| P1     | **Road 无画布绘制/数值点**，只能 LayerTree 新建空 road + 拖 lane；不能 rename/reorder/non-empty delete section；road boundary 无手工边/holes | 新画路网时操作绕、section/边界管理弱  | 增加 road 工具或 section 管理面板；支持非空 section 删除/重命名、边界手工编辑 |
| P1     | **Lane 逐点宽度/road sample 不可编辑**：宽度只按比例缩放剖面                                                                                 | 无法逐点复刻官方变宽采样              | 提供 sample/width 逐点编辑表并支持 road sample 派生/编辑                      |
| P1     | **Sim/Routing 配置不可见、routing txt 未进菜单**；sim txt 无 UI 入口                                                                         | 无法按 Apollo 版本调节参数或导出 text | 增加导出选项/配置面板；把 routing text 与 sim text 暴露到 UI                  |
| P1     | **Scenario 时间轴只读展示；storyboard 高级结构未建模**（AND/OR、act 触发、priority/maxExec）                                                 | 复杂场景创作受限                      | 增加关键帧拖拽/条件组/触发树编辑；非 worldPosition 位置解析或显式提示         |
| P1     | **Header bounds 只读**（projection 已可通过 ProjPicker 切换）                                                                                | 无法直接改 bounds                     | 如需精确 bounds 覆盖，增加显式编辑并校验几何范围                              |
| P2     | **Overlap 无手动创建/删除/region 顶点编辑**                                                                                                  | 特殊手工 overlap 不可造               | 保留自动派生；可提供高级手动模式                                              |
| P2     | **附属文件与原始字段**：`metaInfo.json`/`current_start_point.txt` 不读写；无地图 raw 字段编辑器                                              | 无法完整产出竞赛目录或补写未建模字段  | 按需增加 sidecar 导入/导出与高级字段覆盖                                      |
| P2     | **OpenDRIVE 只导入不导出**                                                                                                                   | 不能导出 .xodr                        | 按产品需要决定是否实现                                                        |
| P2     | **无地图文件拖放导入**                                                                                                                       | 操作仅文件选择                        | 可增加 drag/drop                                                              |
| P2     | **部分只读字段**：signal 子灯增删/location、多段中心线编辑合并为单段等                                                                       | 少量官方字段不能 UI 修改              | 按真实用户需求逐项评估                                                        |
| P2     | **多文档标签页/分屏编辑**                                                                                                                    | 单文档模型；不能同时对比两张官方地图  | 若 QA 需要对照，增加多文档/dual view                                          |
| P2     | **Scenario 预览语义**：密集障碍无可行绕行间隙时 ego 仍停住；不模拟评分/碰撞                                                                  | 部分竞赛场景回放与真值有差异          | 按产品需要增强避障/评分仿真，或明确预览为近似                                 |

### R.3 结论

对于**“制作/编辑 Apollo HD Map 并导出可被 Apollo 识别的 base/sim/routing 产物”**，当前功能与 UI 已覆盖主要闭环，并且对 commit `ecc1689` 新增的 10 张地图与 11 个 2026CCF_决赛场景达到：**导入/渲染/round-trip 全部无损、编辑官方数据不再破坏性重写、语义级纯 GUI 手绘可行**。剩余 P1 缺口主要影响**逐点变宽/road sample 精修、road section 与边界手工管理、场景高级 storyboard 创作、参数化/文本导出暴露**。如果产品目标只是“地图编辑 + 官方地图复现 + 导出 + 竞赛场景回放”，现有能力已基本足够；如果要做“场景创作工具 / Apollo 全家桶替换”，需要把 R.2 的 P1 项纳入后续迭代。

---

## S. 现有自动化测试资产与清理记录

### S.1 测试分层

| 层                   | 位置                                                 | 覆盖内容                                                          | 保留原则                                                    |
| -------------------- | ---------------------------------------------------- | ----------------------------------------------------------------- | ----------------------------------------------------------- |
| Core 单元测试        | `src/core/**/__tests__`                              | geometry、derive、overlap、FSM、workers                           | 纯函数/算法/协议边界；保留行为断言，不为覆盖率堆无意义 mock |
| Store 测试           | `src/store/__tests__`                                | mapStore、mutation pipeline、settings/license/scenario            | 状态转换与持久化/错误边界                                   |
| IO / Proto 测试      | `src/io/**/__tests__`                                | codec、bridge、projection、OpenDRIVE、scenario、官方地图 fidelity | round-trip/字段保真/损坏输入/协议行为                       |
| Hook / 组件 SSR 测试 | `src/hooks/__tests__`、`src/components/**/__tests__` | 事件路由、表单、面板、命令面板、树/搜索                           | 交互结果与可访问性；保留有行为价值的 SSR/交互测试           |
| E2E                  | `tests/e2e/`                                         | 真实浏览器导入导出、绘制、编辑、面板、场景、许可                  | 只保留覆盖完整用户旅程的用例，去掉重复 smoke                |
| Benchmark            | `src/**/__tests__/*.bench.ts`                        | 大图/热路径性能                                                   | 与预算门禁配合，不放普通断言                                |

### S.2 本次整理的删除/改名校验

- **删除** `tests/e2e/smoke.spec.ts`：与 `app-smoke.spec.ts`、`harness-smoke.spec.ts` 重复的浅层启动 smoke；启动验证由后两者覆盖。
- **改名** `src/io/proto/__tests__/__tmp_mapdata_fidelity.test.ts` → `officialMapFidelity.test.ts`：
  - 去掉 “TEMP / 删除 / 写报告到 /tmp” 临时审计语义；
  - 保留正式断言：官方地图全字段路径不丢失、值不漂移、字节 round-trip 无 delta；
  - 删除两个仅断言“发现至少一张地图”的低价值用例。
- **改名** `src/hooks/__tests__/mapEventRouterBranches.agent59.test.ts` → `mapEventRouterBranches.test.ts`。
- **改名** `src/io/scenario/__tests__/parseBranches.agent56.test.ts` → `parseBranches.test.ts`，去掉 describe 中的 agent 编号。
- **保留** `serializeBranches.test.ts`、`protoBranchCoverage.test.ts`、`storeBranchCoverage.test.ts` 等：虽然按分支组织，但断言的是可观察行为（序列化保留/修复、错误输入、状态 fallback），不是 tautology/源码文本检查。

### S.3 保留但需持续维护的测试

- `serializeBranches.test.ts`（约 1292 行）：覆盖 Apollo/OpenSCENARIO 原始文档 sparse/malformed 字段的 preserve-and-patch 行为；若后续重构 serializer，应优先保留行为断言并可拆分分文件。
- 官方地图 LFS 相关测试：CI checkout 不取 LFS 时必须跳过 pointer 文件（统一使用 `hasMapBin`/size 检查），本地有 LFS 对象时执行完整 fidelity/end-to-end。
- 旧 WIP 测试文件（如未提交的 `mapIO.worker.integration.test.ts`、OpenDRIVE/scenario 新测试）不在本次整理范围内，由对应功能负责人收尾后纳入。
- 新资产（commit `ecc1689`）相关回归测试：`reconcileOfficialMaps.test.ts`（官方图 overlap 保留 + 幂等）、`mapMutationPipelineScope.test.ts`（属性编辑零副作用）、`mapTopologyImport.test.ts`/`mapStore.rename.test.ts`（拓扑覆盖与改名）、`schemaReferenceRules.test.ts`、`obstacleLifecycle.test.ts`、`scenarioEntityCategoryTrigger.test.ts`、`realMapScenarios.test.ts`/`avoidance.test.ts`（真实场景路由与避障）、`tests/e2e/task-progress-regression.spec.ts`（React #185）。语料计数期望为 **380**。

---

## T. 后续测试自动化建议

1. 把 `TC-SMOKE-*` 与官方地图 round-trip 固化为 CI 端到端测试（已有 `officialMapEndToEnd.test.ts` 基础上扩展）。
2. 对 `TC-EDIT-*`、`TC-DERIVE-*` 用 Playwright 或 component test 做稳定自动化；几何交互可用 fake map / 事件注入。
3. 对 `TC-EXP-*` 对导出产物做 proto schema 解码 + 关键字段断言。
4. 对 `TC-LIC-*` 用 Electron test/IPC mock 覆盖状态机；hardening 走真实打包产物。
5. 每次新增功能先在本需求文档加 `FR-*`，再在本文档加 `TC-*`，保持一一对应。
