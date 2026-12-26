# 长耗时操作设计规范

适用于任何可能让用户等待、或可能阻塞渲染线程的操作：地图导入/导出、投影切换、
冷层重建、Overlap 全量重算、工具箱几何算法，以及未来新增的批量编辑/分析任务。

判断阈值（满足任一即适用）：

- 预计耗时超过 150 ms；
- 需要遍历 ≥ 1,000 个实体或 ≥ 100,000 个几何点；
- 需要跨多个批次、Worker round-trip 或异步等待。

## 1. 必须可见：百分比 + 数量 + ETA

统一使用 `useTaskProgressStore`，由 `TaskProgressOverlay` 渲染，禁止自带第二套进度 UI。

- `beginTask` 必须设置 `progress: 0`，不要使用 `progress: null`（未知进度会让用户
  看不到百分比和 ETA）。
- 能计数时必须提供 `processed` / `total` / `unit`（`entities`、`features`、`bytes`）。
- 进行中按阶段更新 `progress`（0..1），至少每 ~100 ms 更新一次，保持单调递增；
  阶段权重按实际耗时分配，而不是平均分段。
- 结束前显式报告 `progress: 1`，然后在 `finally` 中 `endTask(taskId)`。
- ETA 由 `estimateEtaSeconds(startedAt, now, progress)` 自动计算；进度长时间不更新
  会让 ETA 失真，因此禁止长时间停留在同一个百分比。
- 短暂任务用 `visibleAfterMs`（默认 300 ms，后台渲染可到 1000 ms）避免闪烁。

## 2. 不允许卡死渲染线程

- CPU 重活优先放 Worker（如 `overlap.worker`、`spatial.worker`、`apolloIO.worker`）。
- 只能跑在主线程的算法必须协作式分片：每个时间片预算约 8 ms，随后让出
  事件循环并上报进度。优先用 `setTimeout(0)` 等普通优先级任务，确保浏览器
  能在分片之间绘制进度浮层；`scheduler.yield()` 的 continuation 优先级较高，
  连续循环时可能饿死绘制与定时器。
- 禁止一次性同步遍历百万级点/执行 O(N²) 配对后直接改 store。
- 单次不可中断的临界区应控制在约 0.5 s 内；超过时继续拆分阶段或在 Worker 中执行。
- Worker 进度消息要节流（约 100 ms 一次），避免反向淹没主线程。

## 3. 并发、一致性与可取消

- 异步修改地图前记录 `current = get().entities` 快照；提交前检查
  `get().entities === current`，如果期间用户改过地图则返回/提示 `stale`，
  并重置共享空间索引、lane 拓扑缓存与 arc-length 缓存。
- 大批量写回保持单次 store 事务（单步 undo/redo）。
- 任务自身需要写入 store 时，不要给自己的任务设置 `blocksEditing: true`，
  否则 `assertEditable` 会拦截自己的写入；要么使用非阻塞任务 + stale 检查，
  要么使用显式内部提交通道。
- 只读许可、后台导入/渲染确实需要禁止编辑时，按钮必须禁用并显示明确原因，
  不能点击后再报一个无关的“没有数据”错误。
- 任务抛出错误时在 `finally` 中清理 busy 状态、worker 与超时定时器；超时时间
  必须覆盖真实大图耗时（Overlap 全量计算默认 10 分钟）。

## 4. 交互体验

- 进度浮层保持 `pointer-events-none`，允许用户平移/缩放地图。
- 同一时间只允许一个独占工具箱任务：执行中禁用相关按钮与输入框。
- 锁定提示必须区分：地图渲染中 / 只读模式 / 地图已变更 / 执行失败。
- 操作完成后显示结果摘要（处理实体数、点数变化、Overlap 统计等），不要静默结束。

## 5. 算法与性能要求

- 热路径避免重复分配与重复排序：例如 lane 宽度采样先排序一次再线性插值；
  RDP 使用 `Float64Array` 预投影而不是为每个点创建对象。
- 批量写回前对副作用去重：例如 road boundary 先建立 lane → road 索引，每条
  affected road 只重算一次。
- 几何相交前先做 bbox 预筛；全量 Overlap 在 Sunnyvale Big Loop 上的基准测量从
  约 115 s 降到约 10 s。
- 用真实大图测量并记录基线，不以“理论上更快”代替数据。

## 6. 测试要求

新增或修改耗时操作时，至少覆盖：

- 进度回调覆盖首尾与中间阶段，百分比、processed/total 正确；
- 浮层能渲染百分比、数量与 ETA；
- 任务结束后 activeTask 被清理；
- 并发修改返回 `stale` 且不覆盖新数据；
- 算法优化与旧实现结果一致（点坐标、统计、拓扑/Overlap 结果）。

## 7. 现状覆盖

| 操作                             | 执行位置                    | 进度/百分比              | ETA  | 非阻塞                                             |
| -------------------------------- | --------------------------- | ------------------------ | ---- | -------------------------------------------------- |
| Apollo 导入                      | `apolloIO.worker`           | 分阶段 + 实体分块        | 自动 | Worker + 分批回传                                  |
| Apollo 导出                      | `apolloIO.worker`           | 分阶段                   | 自动 | Worker                                             |
| OpenDRIVE 导入                   | `openDrive.worker`          | 里程碑（读取/解析/应用） | 自动 | Worker                                             |
| 冷层重建                         | `spatial.worker` + MapLibre | 编译/拼接/上传           | 自动 | Worker + 单次 `setData`                            |
| 道路点下采样（Toolbox simplify） | 主线程协作分片              | 下采样 + 应用两阶段      | 自动 | 8 ms 时间片 + 阶段间让出；`preserveDerived` 只减点 |
| 重算派生字段                     | 主线程协作分片              | 重算 + 应用两阶段        | 自动 | 8 ms 时间片 + 阶段间让出                           |
| 重算 Overlap                     | `overlap.worker`            | 逐 lane 扫描进度         | 自动 | Worker                                             |

> **下采样只减点（`preserveDerived`）**：Toolbox 的 `Apply simplification` 以
> `applyEntitiesAsync(changes, { preserveDerived: true })` 写回，只减少 lane/road 曲线点数
> （`simplifyLane` 保留左右采样/边界类型/拓扑，`simplifyRoad` 只简化 section 边界点），
> **不重算** lane 边界/采样、lane 拓扑、overlap 或 road boundary；写回后只重置空间索引与
> lane 缓存。`重算派生字段` 与 `重算 Overlap` 仍走完整 mutation 管线，不要混用。Road Inspector
> 的边界与 section 编辑同样使用 `preserveDerived`，避免 reconcile 覆盖已编辑的 outer/hole 边；
> Toolbox 的批量实体属性（`src/core/elements/attributes/` 的 parser/apply，经
> `mapStore.applyBulkAttributes` 写入，ID 变更走 `renameEntityIds` 批量重命名）直接写入解析后的
> 属性/创建结果，不走 derive 管线，只重置空间索引、lane 拓扑与 arc-length 缓存。该不变量是
> [精确复刻流水线](./exact-retrace-pipeline.md) 的基础（下采样目标与原图实体计数/拓扑/overlap
> 保持一致）。

## 8. 评审清单

- [ ] 有 `beginTask(progress: 0)` 和最终 `progress: 1`？
- [ ] 进度更新频率足以让 ETA 收敛？是否提供 processed/total？
- [ ] 是否存在 > 0.5 s 的同步主线程块？是否移到 Worker 或时间片？
- [ ] 是否有并发快照/stale 保护、缓存清理与单事务提交？
- [ ] 锁定/只读时 UI 是否明确禁用并说明原因？
- [ ] 是否有覆盖进度、ETA、stale 与算法等价性的测试？
