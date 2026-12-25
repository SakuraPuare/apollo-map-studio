---
title: 从空白重绘 sunnyvale_loop
description: 把 sunnyvale_loop 下采样到 0.25 m 后从空白工作区按步骤重绘并导出回读。
---

# 从空白重绘 `sunnyvale_loop`（0.25 m 下采样）

- 源文件：`assets/map_data/sunnyvale_loop/base_map.bin`
- 投影：`+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 10N）
- 实体：lane 3061 / road 1780 / polygon 273 / line 103（overlap 由工具自动派生）
- 抽稀：lane 点 538032 → 9483（−98.2%）；多边形点 3393 → 2844；线状点 366 → 206
- 配方：`tests/e2e/fixtures/draw-recipes/maps/sunnyvale_loop.json`
- 完整逐实体步骤下载：[retrace-steps/maps/sunnyvale_loop.md](/retrace-steps/maps/sunnyvale_loop.md)

## 第 1 步：准备空白工作区

1. 打开空白工作区，确认状态栏为 `Drawing` 且 `Entities: 0`。
2. 在设置中关闭网格吸附（`snapEnabled=false`、`gridEnabled=false`），避免 0.25 m 级锚点被吸附改写。
3. 把视野对准配方 bounds：西南 (-122.03076060, 37.40239958)，东北 (-121.99618520, 37.41849372)。

## 第 2 步：画车道

- 共 3061 条，宽度分布：2.50 m × 468，2.75 m × 31，3.00 m × 268，3.25 m × 808，3.50 m × 754，3.75 m × 732；方向：FORWARD × 3061。
- 每条 lane 操作：点击 **Lane** → 设置 Direction/Lanes/Lane width → 点击 **Draw Bezier** → 依次单击锚点 → 按 **Enter** 提交。
- 共 3061 条（大图）：按配方 `lanes` 顺序分批绘制，建议先画完一批再放大/平移；每条 lane 的选项与锚点坐标见 [完整步骤](/retrace-steps/maps/sunnyvale_loop.md)（逐实体完整清单）与配方 JSON。

- 前 5 条示例：lane_1（2 点，3.25 m）；lane_2（2 点，3.25 m）；lane_3（9 点，3.75 m）；lane_4（4 点，3.75 m）；lane_5（3 点，3.75 m）。

## 第 3 步：画多边形

- 计数：crosswalk × 52，junction × 218，clearArea × 3。
- 操作：点击对应元素按钮 → **Draw Polygon** → 依次单击顶点 → **Enter**。junction/crosswalk/pncJunction/clearArea/area 自动闭合；parkingSpace 保持 4 点开放环。
- 273 个多边形逐个顶点坐标见 [完整步骤](/retrace-steps/maps/sunnyvale_loop.md)。

## 第 4 步：画线状实体

- 计数：stopSign × 38，signal × 46，yieldSign × 11，speedBump × 8。
- 操作：点击对应元素按钮 → **Draw Polyline** → 依次单击端点 → **Enter**。
- 103 条线状实体端点坐标见 [完整步骤](/retrace-steps/maps/sunnyvale_loop.md)。

## 第 5 步：创建 Road 并拖入车道

打开 Layers 面板，按顺序点击 **Road** 创建 `road_1…`；多 section 的道路在 Inspector 中点击 **Add section**；把对应 `lane_i` 行拖到 `road_k` 的 section 行上。
- 共 1780 条 road，完整 section 分组见 [完整步骤](/retrace-steps/maps/sunnyvale_loop.md)。

## 导出与回读

1. 菜单 `File → Export base_map txt`。
2. 在 **Choose Coordinate System** 中点击 **Custom PROJ**，粘贴 `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`，点击 **Use this projection**。
3. 下载 `apollo-map-*.txt` 后，菜单 `File → Import Apollo Map` 重新导入，核对状态栏计数。

## 自动化测试

```bash
DRAW_RETRACE_MAP=sunnyvale_loop PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "sunnyvale_loop:"
```
