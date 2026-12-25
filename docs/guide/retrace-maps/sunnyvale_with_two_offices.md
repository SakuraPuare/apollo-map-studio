---
title: 从空白重绘 sunnyvale_with_two_offices
description: 把 sunnyvale_with_two_offices 下采样到 0.25 m 后从空白工作区按步骤重绘并导出回读。
---

# 从空白重绘 `sunnyvale_with_two_offices`（0.25 m 下采样）

- 源文件：`assets/map_data/sunnyvale_with_two_offices/base_map.bin`
- 投影：`+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 10N）
- 实体：lane 3688 / road 2281 / polygon 307 / line 176（overlap 由工具自动派生）
- 抽稀：lane 点 528421 → 11007（−97.9%）；多边形点 3984 → 3249；线状点 723 → 352
- 配方：`tests/e2e/fixtures/draw-recipes/maps/sunnyvale_with_two_offices.json`
- 完整逐实体步骤下载：[retrace-steps/maps/sunnyvale_with_two_offices.md](/retrace-steps/maps/sunnyvale_with_two_offices.md)

## 第 1 步：准备空白工作区

1. 打开空白工作区，确认状态栏为 `Drawing` 且 `Entities: 0`。
2. 在设置中关闭网格吸附（`snapEnabled=false`、`gridEnabled=false`），避免 0.25 m 级锚点被吸附改写。
3. 把视野对准配方 bounds：西南 (-122.02848150, 37.40293892)，东北 (-121.99950400, 37.41849372)。

## 第 2 步：画车道

- 共 3688 条，宽度分布：2.50 m × 570，2.75 m × 130，3.00 m × 363，3.25 m × 945，3.50 m × 906，3.75 m × 774；方向：FORWARD × 3688。
- 每条 lane 操作：点击 **Lane** → 设置 Direction/Lanes/Lane width → 点击 **Draw Bezier** → 依次单击锚点 → 按 **Enter** 提交。
- 共 3688 条（大图）：按配方 `lanes` 顺序分批绘制，建议先画完一批再放大/平移；每条 lane 的选项与锚点坐标见 [完整步骤](/retrace-steps/maps/sunnyvale_with_two_offices.md)（逐实体完整清单）与配方 JSON。

- 前 5 条示例：lane_1（2 点，3.50 m）；lane_2（2 点，2.50 m）；lane_3（2 点，3.25 m）；lane_4（2 点，3.50 m）；lane_5（2 点，3.75 m）。

## 第 3 步：画多边形

- 计数：crosswalk × 70，junction × 214，clearArea × 13，parkingSpace × 10。
- 操作：点击对应元素按钮 → **Draw Polygon** → 依次单击顶点 → **Enter**。junction/crosswalk/pncJunction/clearArea/area 自动闭合；parkingSpace 保持 4 点开放环。
- 307 个多边形逐个顶点坐标见 [完整步骤](/retrace-steps/maps/sunnyvale_with_two_offices.md)。

## 第 4 步：画线状实体

- 计数：stopSign × 48，signal × 110，yieldSign × 18。
- 操作：点击对应元素按钮 → **Draw Polyline** → 依次单击端点 → **Enter**。
- 176 条线状实体端点坐标见 [完整步骤](/retrace-steps/maps/sunnyvale_with_two_offices.md)。

## 第 5 步：创建 Road 并拖入车道

打开 Layers 面板，按顺序点击 **Road** 创建 `road_1…`；多 section 的道路在 Inspector 中点击 **Add section**；把对应 `lane_i` 行拖到 `road_k` 的 section 行上。
- 共 2281 条 road，完整 section 分组见 [完整步骤](/retrace-steps/maps/sunnyvale_with_two_offices.md)。

## 导出与回读

1. 菜单 `File → Export base_map txt`。
2. 在 **Choose Coordinate System** 中点击 **Custom PROJ**，粘贴 `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`，点击 **Use this projection**。
3. 下载 `apollo-map-*.txt` 后，菜单 `File → Import Apollo Map` 重新导入，核对状态栏计数。

## 自动化测试

```bash
DRAW_RETRACE_MAP=sunnyvale_with_two_offices PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "sunnyvale_with_two_offices:"
```
