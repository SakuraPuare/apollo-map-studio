---
title: ProjPickerDialog
description: 导入无 Header.projection.proj 的 Apollo 地图，或在属性面板切换投影时弹出的渐进式 CRS 编辑器——投影方法 → 核心参数 → 高级参数。
---

# ProjPickerDialog

> 源码：`src/features/editor/components/dialogs/ProjPickerDialog.tsx`

## 用途与 UX 角色

`ProjPickerDialog` 是 Apollo `.bin/.txt` 导入流水线的**最后一道护栏**。Apollo 的 `Map.header.projection.proj` 是 PROJ.4 字符串，承载所有 lane corridor / road / signal 几何的本地坐标→WGS84 转换。如果文件缺失这个字段，编辑器无法决定如何把本地米坐标变成经纬度——这时 dialog 弹出。

界面采用渐进式结构，只要求决定坐标变换的参数：

1. **投影方法**：UTM / 横轴墨卡托（tmerc）/ 自定义 PROJ。
2. **核心参数**：UTM 只要求区号 + 半球；tmerc 要求原点纬度、中央经线，可选比例因子。
3. **高级参数**（默认折叠）：tmerc 的 `+x_0` / `+y_0`，以及通用的 `+ellps` / `+datum` / `+units`，默认 `WGS84 / WGS84 / m`。
4. **Resolver 预览**：实时显示最终 PROJ 字符串；切换已有地图时还会显示改动影响（未改变 / 仅更新字符串 / 将重投影整张地图）。

地区预设已从对话框移除；其余 header 元数据（version、vendor 等）在导入后的「地图属性」里编辑。

## 组件接口

`ProjPickerDialog` 不接受 props——通过 `useProjDialogStore` 与外部通信：

```ts
export function ProjPickerDialog(): JSX.Element | null;

// 外部调用方：
useProjDialogStore.getState().request(); // 返回 Promise<string | null>
useProjDialogStore.getState().request({
  purpose: 'switch',
  initialValue: currentProjString,
});
```

| Store 字段           | 说明                                                          |
| -------------------- | ------------------------------------------------------------- |
| `pending: boolean`   | 是否有正在等待的请求                                          |
| `purpose`            | `'import'`（缺失投影）或 `'switch'`（地图属性中编辑已有投影） |
| `initialValue`       | 切换模式下的当前 PROJ 字符串，用于回填表单和判断改动影响      |
| `resolve(s \| null)` | 用户提交时调用——返回 PROJ.4 字符串或 null（取消）             |

`resolve(null)` 后导入流水线 abort，文件不会进入 mapStore。

## 内部状态

```ts
type Mode = 'utm' | 'tmerc' | 'custom';
```

| 字段                        | 初值                    | 说明                           |
| --------------------------- | ----------------------- | ------------------------------ |
| `mode: Mode`                | `'utm'`                 | 投影方法                       |
| `zone` / `hemisphere`       | `50` / `'N'`            | UTM 参数                       |
| `lat0` / `lon0` / `k`       | `''`                    | tmerc 核心参数（`k` 缺省省略） |
| `x0` / `y0`                 | `''`                    | tmerc 高级偏移（折叠区）       |
| `ellps` / `datum` / `units` | `WGS84` / `WGS84` / `m` | 通用高级参数（折叠区）         |
| `custom`                    | `''`                    | 自定义 PROJ.4 字符串           |

每次 dialog 打开（`pending` 由 false → true），用 `initialStateForProj(initialValue)` 重置全部状态：
UTM/tmerc 字符串会被解析回填到对应字段，其余 `+proj` 进入自定义模式。

## 字符串合成

`composeProj(state)` 只拼接当前方法可见的字段：

- **UTM**：`+proj=utm +zone=N [+south] [+ellps=…] [+datum=…] [+units=…] +no_defs`
- **tmerc**：`+proj=tmerc +lat_0=… +lon_0=… [+k=…] [+x_0=…] [+y_0=…] [+ellps=…] [+datum=…] [+units=…] +no_defs`
- **自定义**：`sanitizeProjString(custom)`

tmerc 必须填写有限数值的 `lat_0` / `lon_0` 才能提交；可选数值非法时同样禁用提交。

## 改动影响（切换模式）

切换已有地图时，预览下方显示 `data-testid="projection-impact"`：

- `Projection unchanged`：字符串未变。
- `Same transform — only the PROJ string is updated`：`areProjectionsEquivalent` 判定新旧字符串描述同一 2D 变换（参数顺序、`+no_defs`、`+ellps=WGS84` vs `+datum=WGS84`、`+units=m` vs `+to_meter=1` 等），只更新存储字符串，不重投影。
- `Coordinate transform changes`：会重新投影场景坐标、OpenDRIVE 解析器与 bounds。

## 相关工具函数（`src/io/proto/projection.ts`）

- `sanitizeProjString(s)` — 去除 Apollo 模板 `{}`，trim
- `parseProjParams(s)` / `getProjParam(params, key)` / `formatProjParams(params)` — PROJ 参数解析与回写
- `utmProjString(zone, hemisphere)` / `tmercProjString(options)` — 常用投影字符串构造
- `areProjectionsEquivalent(a, b)` — 2D 坐标变换等价判断（忽略非计算项与等价默认值）
- `makeProjection(projString)` — proj4 双向投影器

## 键盘与交互

| 操作         | 方式                                                 |
| ------------ | ---------------------------------------------------- |
| 切换投影方法 | 点击 `UTM zone` / `tmerc` / `Custom PROJ`            |
| 展开高级参数 | 点击 `Advanced parameters`                           |
| 提交         | 点击 `Use this projection` / `切换投影` 或表单内回车 |
| 取消         | `Esc` / `Cancel` / 点击遮罩                          |
