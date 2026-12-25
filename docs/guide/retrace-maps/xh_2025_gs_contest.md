---
title: 从空白重绘 xh_2025_gs_contest
description: 把 xh_2025_gs_contest 下采样到 0.25 m 后从空白工作区按步骤重绘并导出回读。
---

# 从空白重绘 `xh_2025_gs_contest`（0.25 m 下采样）

- 源文件：`assets/map_data/xh_2025_gs_contest/base_map.bin`
- 投影：`+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 50N）
- 实体：lane 224（可绘制 223，退化 <5 cm 跳过 1） / road 131 / polygon 67 / line 8（overlap 由工具自动派生）
- 抽稀：lane 点 16582 → 703（−95.8%）；多边形点 284 → 268；线状点 16 → 16
- 配方：`tests/e2e/fixtures/draw-recipes/maps/xh_2025_gs_contest.json`
- 完整逐实体步骤下载：[retrace-steps/maps/xh_2025_gs_contest.md](/retrace-steps/maps/xh_2025_gs_contest.md)

## 第 1 步：准备空白工作区

1. 打开空白工作区，确认状态栏为 `Drawing` 且 `Entities: 0`。
2. 在设置中关闭网格吸附（`snapEnabled=false`、`gridEnabled=false`），避免 0.25 m 级锚点被吸附改写。
3. 把视野对准配方 bounds：西南 (116.09909542, 40.09286988)，东北 (116.11306052, 40.09787644)。

## 第 2 步：画车道

- 共 224 条，宽度分布：3.75 m × 224；方向：FORWARD × 224。
- 每条 lane 操作：点击 **Lane** → 设置 Direction/Lanes/Lane width → 点击 **Draw Bezier** → 依次单击锚点 → 按 **Enter** 提交。
- 共 224 条，逐条坐标超过页面可读范围；下表列出每条 lane 的选项与锚点数，完整坐标见 [完整步骤](/retrace-steps/maps/xh_2025_gs_contest.md)。

| lane | 宽度 (m) | 方向 | 锚点数 | 所属 road |
| --- | ---: | --- | ---: | --- |
| lane_1 | 3.75 | FORWARD | 2 | road_1 |
| lane_2 | 3.75 | FORWARD | 2 | road_2 |
| lane_3 | 3.75 | FORWARD | 2 | road_3 |
| lane_4 | 3.75 | FORWARD | 2 | road_4 |
| lane_5 | 3.75 | FORWARD | 2 | road_5 |
| lane_6 | 3.75 | FORWARD | 2 | road_5 |
| lane_7 | 3.75 | FORWARD | 2 | road_6 |
| lane_8 | 3.75 | FORWARD | 2 | road_7 |
| lane_9 | 3.75 | FORWARD | 2 | road_8 |
| lane_10 | 3.75 | FORWARD | 2 | road_1 |
| lane_11 | 3.75 | FORWARD | 2 | road_4 |
| lane_12 | 3.75 | FORWARD | 2 | road_9 |
| lane_13 | 3.75 | FORWARD | 2 | road_2 |
| lane_14 | 3.75 | FORWARD | 2 | road_10 |
| lane_15 | 3.75 | FORWARD | 2 | road_11 |
| lane_16 | 3.75 | FORWARD | 5 | road_12 |
| lane_17 | 3.75 | FORWARD | 2 | road_13 |
| lane_18 | 3.75 | FORWARD | 2 | road_14 |
| lane_19 | 3.75 | FORWARD | 9 | road_15 |
| lane_20 | 3.75 | FORWARD | 2 | road_16 |
| lane_21 | 3.75 | FORWARD | 2 | road_16 |
| lane_22 | 3.75 | FORWARD | 2 | road_17 |
| lane_23 | 3.75 | FORWARD | 2 | road_18 |
| lane_24 | 3.75 | FORWARD | 7 | road_19 |
| lane_25 | 3.75 | FORWARD | 2 | road_18 |
| lane_26 | 3.75 | FORWARD | 2 | road_18 |
| lane_27 | 3.75 | FORWARD | 8 | road_20 |
| lane_28 | 3.75 | FORWARD | 8 | road_21 |
| lane_29 | 3.75 | FORWARD | 2 | road_22 |
| lane_30 | 3.75 | FORWARD | 2 | road_22 |
| lane_31 | 3.75 | FORWARD | 2 | road_22 |
| lane_32 | 3.75 | FORWARD | 9 | road_23 |
| lane_33 | 3.75 | FORWARD | 9 | road_24 |
| lane_34 | 3.75 | FORWARD | 2 | road_25 |
| lane_35 | 3.75 | FORWARD | 2 | road_25 |
| lane_36 | 3.75 | FORWARD | 2 | road_25 |
| lane_37 | 3.75 | FORWARD | 2 | road_26 |
| lane_38 | 3.75 | FORWARD | 2 | road_26 |
| lane_39 | 3.75 | FORWARD | 2 | road_26 |
| lane_40 | 3.75 | FORWARD | 2 | road_27 |
| lane_41 | 3.75 | FORWARD | 2 | road_27 |
| lane_42 | 3.75 | FORWARD | 2 | road_27 |
| lane_43 | 3.75 | FORWARD | 7 | road_28 |
| lane_44 | 3.75 | FORWARD | 7 | road_29 |
| lane_45 | 3.75 | FORWARD | 8 | road_30 |
| lane_46 | 3.75 | FORWARD | 2 | road_31 |
| lane_47 | 3.75 | FORWARD | 2 | road_31 |
| lane_48 | 3.75 | FORWARD | 2 | road_31 |
| lane_49 | 3.75 | FORWARD | 9 | road_32 |
| lane_50 | 3.75 | FORWARD | 9 | road_33 |
| lane_51 | 3.75 | FORWARD | 9 | road_34 |
| lane_52 | 3.75 | FORWARD | 2 | road_35 |
| lane_53 | 3.75 | FORWARD | 7 | road_36 |
| lane_54 | 3.75 | FORWARD | 2 | road_37 |
| lane_55 | 3.75 | FORWARD | 2 | road_37 |
| lane_56 | 3.75 | FORWARD | 2 | road_38 |
| lane_57 | 3.75 | FORWARD | 2 | road_39 |
| lane_58 | 3.75 | FORWARD | 2 | road_39 |
| lane_59 | 3.75 | FORWARD | 2 | road_40 |
| lane_60 | 3.75 | FORWARD | 2 | road_40 |
| lane_61 | 3.75 | FORWARD | 2 | road_40 |
| lane_62 | 3.75 | FORWARD | 2 | road_41 |
| lane_63 | 3.75 | FORWARD | 2 | road_41 |
| lane_64 | 3.75 | FORWARD | 2 | road_41 |
| lane_65 | 3.75 | FORWARD | 6 | road_42 |
| lane_66 | 3.75 | FORWARD | 2 | road_43 |
| lane_67 | 3.75 | FORWARD | 2 | road_43 |
| lane_68 | 3.75 | FORWARD | 2 | road_44 |
| lane_69 | 3.75 | FORWARD | 2 | road_45 |
| lane_70 | 3.75 | FORWARD | 2 | road_45 |
| lane_71 | 3.75 | FORWARD | 2 | road_46 |
| lane_72 | 3.75 | FORWARD | 2 | road_46 |
| lane_73 | 3.75 | FORWARD | 2 | road_47 |
| lane_74 | 3.75 | FORWARD | 2 | road_48 |
| lane_75 | 3.75 | FORWARD | 2 | road_49 |
| lane_76 | 3.75 | FORWARD | 2 | road_50 |
| lane_77 | 3.75 | FORWARD | 2 | road_51 |
| lane_78 | 3.75 | FORWARD | 2 | road_52 |
| lane_79 | 3.75 | FORWARD | 2 | road_52 |
| lane_80 | 3.75 | FORWARD | 9 | road_53 |
| lane_81 | 3.75 | FORWARD | 9 | road_54 |
| lane_82 | 3.75 | FORWARD | 2 | road_55 |
| lane_83 | 3.75 | FORWARD | 2 | road_56 |
| lane_84 | 3.75 | FORWARD | 2 | road_55 |
| lane_85 | 3.75 | FORWARD | 2 | road_57 |
| lane_86 | 3.75 | FORWARD | 2 | road_58 |
| lane_87 | 3.75 | FORWARD | 2 | road_58 |
| lane_88 | 3.75 | FORWARD | 2 | road_59 |
| lane_89 | 3.75 | FORWARD | 2 | road_59 |
| lane_90 | 3.75 | FORWARD | 2 | road_56 |
| lane_91 | 3.75 | FORWARD | 2 | road_57 |
| lane_92 | 3.75 | FORWARD | 2 | road_60 |
| lane_93 | 3.75 | FORWARD | 2 | road_61 |
| lane_94 | 3.75 | FORWARD | 2 | road_62 |
| lane_95 | 3.75 | FORWARD | 2 | road_62 |
| lane_96 | 3.75 | FORWARD | 2 | road_63 |
| lane_97 | 3.75 | FORWARD | 2 | road_63 |
| lane_98 | 3.75 | FORWARD | 2 | road_64 |
| lane_99 | 3.75 | FORWARD | 2 | road_64 |
| lane_100 | 3.75 | FORWARD | 2 | road_65 |
| lane_101 | 3.75 | FORWARD | 2 | road_65 |
| lane_102 | 3.75 | FORWARD | 2 | road_66 |
| lane_103 | 3.75 | FORWARD | 2 | road_66 |
| lane_104 | 3.75 | FORWARD | 2 | road_67 |
| lane_105 | 3.75 | FORWARD | 2 | road_67 |
| lane_106 | 3.75 | FORWARD | 2 | road_68 |
| lane_107 | 3.75 | FORWARD | 2 | road_68 |
| lane_108 | 3.75 | FORWARD | 2 | road_69 |
| lane_109 | 3.75 | FORWARD | 2 | road_69 |
| lane_110 | 3.75 | FORWARD | 2 | road_70 |
| lane_111 | 3.75 | FORWARD | 8 | road_71 |
| lane_112 | 3.75 | FORWARD | 2 | road_72 |
| lane_113 | 3.75 | FORWARD | 2 | road_72 |
| lane_114 | 3.75 | FORWARD | 2 | road_73 |
| lane_115 | 3.75 | FORWARD | 2 | road_73 |
| lane_116 | 3.75 | FORWARD | 2 | road_74 |
| lane_117 | 3.75 | FORWARD | 2 | road_74 |
| lane_118 | 3.75 | FORWARD | 2 | road_75 |
| lane_119 | 3.75 | FORWARD | 2 | road_75 |
| lane_120 | 3.75 | FORWARD | 7 | road_76 |
| lane_121 | 3.75 | FORWARD | 2 | road_77 |
| lane_122 | 3.75 | FORWARD | 2 | road_77 |
| lane_123 | 3.75 | FORWARD | 2 | road_78 |
| lane_124 | 3.75 | FORWARD | 2 | road_78 |
| lane_125 | 3.75 | FORWARD | 2 | road_79 |
| lane_126 | 3.75 | FORWARD | 2 | road_79 |
| lane_127 | 3.75 | FORWARD | 2 | road_79 |
| lane_128 | 3.75 | FORWARD | 2 | road_80 |
| lane_129 | 3.75 | FORWARD | 2 | road_80 |
| lane_130 | 3.75 | FORWARD | 2 | road_80 |
| lane_131 | 3.75 | FORWARD | 2 | road_81 |
| lane_132 | 3.75 | FORWARD | 2 | road_82 |
| lane_133 | 3.75 | FORWARD | 8 | road_83 |
| lane_134 | 3.75 | FORWARD | 2 | road_84 |
| lane_135 | 3.75 | FORWARD | 2 | road_85 |
| lane_136 | 3.75 | FORWARD | 2 | road_85 |
| lane_137 | 3.75 | FORWARD | 2 | road_85 |
| lane_138（跳过） | 3.75 | FORWARD | 2 | road_86 |
| lane_139 | 3.75 | FORWARD | 2 | road_87 |
| lane_140 | 3.75 | FORWARD | 2 | road_87 |
| lane_141 | 3.75 | FORWARD | 2 | road_87 |
| lane_142 | 3.75 | FORWARD | 2 | road_88 |
| lane_143 | 3.75 | FORWARD | 2 | road_89 |
| lane_144 | 3.75 | FORWARD | 2 | road_88 |
| lane_145 | 3.75 | FORWARD | 2 | road_88 |
| lane_146 | 3.75 | FORWARD | 2 | road_89 |
| lane_147 | 3.75 | FORWARD | 2 | road_89 |
| lane_148 | 3.75 | FORWARD | 9 | road_90 |
| lane_149 | 3.75 | FORWARD | 2 | road_91 |
| lane_150 | 3.75 | FORWARD | 2 | road_91 |
| lane_151 | 3.75 | FORWARD | 2 | road_92 |
| lane_152 | 3.75 | FORWARD | 9 | road_93 |
| lane_153 | 3.75 | FORWARD | 2 | road_94 |
| lane_154 | 3.75 | FORWARD | 2 | road_94 |
| lane_155 | 3.75 | FORWARD | 2 | road_94 |
| lane_156 | 3.75 | FORWARD | 2 | road_95 |
| lane_157 | 3.75 | FORWARD | 2 | road_95 |
| lane_158 | 3.75 | FORWARD | 2 | road_95 |
| lane_159 | 3.75 | FORWARD | 2 | road_96 |
| lane_160 | 3.75 | FORWARD | 2 | road_96 |
| lane_161 | 3.75 | FORWARD | 2 | road_96 |
| lane_162 | 3.75 | FORWARD | 2 | road_97 |
| lane_163 | 3.75 | FORWARD | 2 | road_97 |
| lane_164 | 3.75 | FORWARD | 2 | road_98 |
| lane_165 | 3.75 | FORWARD | 2 | road_98 |
| lane_166 | 3.75 | FORWARD | 2 | road_98 |
| lane_167 | 3.75 | FORWARD | 2 | road_99 |
| lane_168 | 3.75 | FORWARD | 2 | road_99 |
| lane_169 | 3.75 | FORWARD | 2 | road_99 |
| lane_170 | 3.75 | FORWARD | 2 | road_100 |
| lane_171 | 3.75 | FORWARD | 2 | road_100 |
| lane_172 | 3.75 | FORWARD | 8 | road_101 |
| lane_173 | 3.75 | FORWARD | 2 | road_102 |
| lane_174 | 3.75 | FORWARD | 2 | road_102 |
| lane_175 | 3.75 | FORWARD | 2 | road_103 |
| lane_176 | 3.75 | FORWARD | 2 | road_103 |
| lane_177 | 3.75 | FORWARD | 9 | road_104 |
| lane_178 | 3.75 | FORWARD | 9 | road_105 |
| lane_179 | 3.75 | FORWARD | 9 | road_106 |
| lane_180 | 3.75 | FORWARD | 2 | road_107 |
| lane_181 | 3.75 | FORWARD | 9 | road_108 |
| lane_182 | 3.75 | FORWARD | 2 | road_109 |
| lane_183 | 3.75 | FORWARD | 2 | road_109 |
| lane_184 | 3.75 | FORWARD | 2 | road_109 |
| lane_185 | 3.75 | FORWARD | 2 | road_110 |
| lane_186 | 3.75 | FORWARD | 2 | road_111 |
| lane_187 | 3.75 | FORWARD | 9 | road_112 |
| lane_188 | 3.75 | FORWARD | 2 | road_113 |
| lane_189 | 3.75 | FORWARD | 2 | road_113 |
| lane_190 | 3.75 | FORWARD | 2 | road_92 |
| lane_191 | 3.75 | FORWARD | 9 | road_114 |
| lane_192 | 3.75 | FORWARD | 9 | road_115 |
| lane_193 | 3.75 | FORWARD | 9 | road_116 |
| lane_194 | 3.75 | FORWARD | 2 | road_117 |
| lane_195 | 3.75 | FORWARD | 2 | road_117 |
| lane_196 | 3.75 | FORWARD | 2 | road_117 |
| lane_197 | 3.75 | FORWARD | 2 | road_118 |
| lane_198 | 3.75 | FORWARD | 2 | road_118 |
| lane_199 | 3.75 | FORWARD | 8 | road_119 |
| lane_200 | 3.75 | FORWARD | 2 | road_120 |
| lane_201 | 3.75 | FORWARD | 2 | road_120 |
| lane_202 | 3.75 | FORWARD | 8 | road_121 |
| lane_203 | 3.75 | FORWARD | 2 | road_122 |
| lane_204 | 3.75 | FORWARD | 2 | road_123 |
| lane_205 | 3.75 | FORWARD | 2 | road_107 |
| lane_206 | 3.75 | FORWARD | 2 | road_107 |
| lane_207 | 3.75 | FORWARD | 2 | road_124 |
| lane_208 | 3.75 | FORWARD | 2 | road_124 |
| lane_209 | 3.75 | FORWARD | 2 | road_124 |
| lane_210 | 3.75 | FORWARD | 2 | road_125 |
| lane_211 | 3.75 | FORWARD | 2 | road_125 |
| lane_212 | 3.75 | FORWARD | 2 | road_125 |
| lane_213 | 3.75 | FORWARD | 9 | road_126 |
| lane_214 | 3.75 | FORWARD | 9 | road_127 |
| lane_215 | 3.75 | FORWARD | 2 | road_128 |
| lane_216 | 3.75 | FORWARD | 2 | road_128 |
| lane_217 | 3.75 | FORWARD | 2 | road_129 |
| lane_218 | 3.75 | FORWARD | 2 | road_129 |
| lane_219 | 3.75 | FORWARD | 9 | road_106 |
| lane_220 | 3.75 | FORWARD | 9 | road_104 |
| lane_221 | 3.75 | FORWARD | 9 | road_105 |
| lane_222 | 3.75 | FORWARD | 9 | road_130 |
| lane_223 | 3.75 | FORWARD | 9 | road_112 |
| lane_224 | 3.75 | FORWARD | 2 | road_131 |

## 第 3 步：画多边形

- 计数：crosswalk × 9，junction × 3，parkingSpace × 52，area × 3。
- 操作：点击对应元素按钮 → **Draw Polygon** → 依次单击顶点 → **Enter**。junction/crosswalk/pncJunction/clearArea/area 自动闭合；parkingSpace 保持 4 点开放环。
- 67 个多边形逐个顶点坐标见 [完整步骤](/retrace-steps/maps/xh_2025_gs_contest.md)。

## 第 4 步：画线状实体

- 计数：signal × 8。
- 操作：点击对应元素按钮 → **Draw Polyline** → 依次单击端点 → **Enter**。
- `signal_1`（2 点）：`(116.09979981, 40.09305900) (116.09980217, 40.09314352)`
- `signal_2`（2 点）：`(116.09966383, 40.09290456) (116.09979239, 40.09290467)`
- `signal_3`（2 点）：`(116.09954144, 40.09539785) (116.09939498, 40.09539703)`
- `signal_4`（2 点）：`(116.09962008, 40.09510097) (116.09978379, 40.09510176)`
- `signal_5`（2 点）：`(116.09981890, 40.09525527) (116.09981768, 40.09531223)`
- `signal_6`（2 点）：`(116.09987692, 40.09766509) (116.09987907, 40.09753519)`
- `signal_7`（2 点）：`(116.09959190, 40.09738880) (116.09974596, 40.09739072)`
- `signal_8`（2 点）：`(116.09969100, 40.09725379) (116.09974725, 40.09725531)`

## 第 5 步：创建 Road 并拖入车道

打开 Layers 面板，按顺序点击 **Road** 创建 `road_1…`；多 section 的道路在 Inspector 中点击 **Add section**；把对应 `lane_i` 行拖到 `road_k` 的 section 行上。
- 共 131 条 road，完整 section 分组见 [完整步骤](/retrace-steps/maps/xh_2025_gs_contest.md)。

## 导出与回读

1. 菜单 `File → Export base_map txt`。
2. 在 **Choose Coordinate System** 中点击 **Custom PROJ**，粘贴 `+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`，点击 **Use this projection**。
3. 下载 `apollo-map-*.txt` 后，菜单 `File → Import Apollo Map` 重新导入，核对状态栏计数。

## 自动化测试

```bash
DRAW_RETRACE_MAP=xh_2025_gs_contest PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "xh_2025_gs_contest:"
```
