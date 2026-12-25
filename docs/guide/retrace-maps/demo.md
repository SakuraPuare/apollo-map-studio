---
title: 从空白重绘 demo
description: 把 demo 下采样到 0.25 m 后从空白工作区按步骤重绘并导出回读。
---

# 从空白重绘 `demo`（0.25 m 下采样）

- 源文件：`assets/map_data/demo/base_map.txt`
- 投影：`+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 10N）
- 实体：lane 1 / road 0 / polygon 0 / line 1（overlap 由工具自动派生）
- 抽稀：lane 点 783 → 8（−99.0%）；多边形点 0 → 0；线状点 3 → 2
- 配方：`tests/e2e/fixtures/draw-recipes/maps/demo.json`
- 完整逐实体步骤下载：[retrace-steps/maps/demo.md](/retrace-steps/maps/demo.md)

## 第 1 步：准备空白工作区

1. 打开空白工作区，确认状态栏为 `Drawing` 且 `Entities: 0`。
2. 在设置中关闭网格吸附（`snapEnabled=false`、`gridEnabled=false`），避免 0.25 m 级锚点被吸附改写。
3. 把视野对准配方 bounds：西南 (-122.02436001, 37.40882190)，东北 (-122.02379395, 37.40984434)。

## 第 2 步：画车道

- 共 1 条，宽度分布：3.50 m × 1；方向：FORWARD × 1。
- 每条 lane 操作：点击 **Lane** → 设置 Direction/Lanes/Lane width → 点击 **Draw Bezier** → 依次单击锚点 → 按 **Enter** 提交。
- 逐条锚点坐标见下方（或完整步骤下载）：

### lane_1（Direction=One-way、Lanes=1、Lane width=3.50 m）

```text
(-122.02379395, 37.40882190)
(-122.02430061, 37.40892954)
(-122.02432520, 37.40894043)
(-122.02434377, 37.40895395)
(-122.02436001, 37.40898300)
(-122.02435986, 37.40900002)
(-122.02434509, 37.40904882)
(-122.02406208, 37.40984434)
```

## 第 4 步：画线状实体

- 计数：stopSign × 1。
- 操作：点击对应元素按钮 → **Draw Polyline** → 依次单击端点 → **Enter**。
- `stopSign_1`（2 点）：`(-122.02408508, 37.40983746) (-122.02404707, 37.40982876)`

## 导出与回读

1. 菜单 `File → Export base_map txt`。
2. 在 **Choose Coordinate System** 中点击 **Custom PROJ**，粘贴 `+proj=utm +zone=10 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`，点击 **Use this projection**。
3. 下载 `apollo-map-*.txt` 后，菜单 `File → Import Apollo Map` 重新导入，核对状态栏计数。

## 自动化测试

```bash
DRAW_RETRACE_MAP=demo PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "demo:"
```
