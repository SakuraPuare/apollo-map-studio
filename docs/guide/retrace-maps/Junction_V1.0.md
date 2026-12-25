---
title: 从空白重绘 Junction_V1.0
description: 把 Junction_V1.0 下采样到 0.25 m 后从空白工作区按步骤重绘并导出回读。
---

# 从空白重绘 `Junction_V1.0`（0.25 m 下采样）

- 源文件：`assets/map_data/Junction_V1.0/base_map.bin`
- 投影：`+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`（Local ENU (tmerc 原点 0,0)）
- 实体：lane 251 / road 232 / polygon 28 / line 21（overlap 由工具自动派生）
- 抽稀：lane 点 26976 → 1252（−95.4%）；多边形点 140 → 112；线状点 42 → 42
- 配方：`tests/e2e/fixtures/draw-recipes/maps/Junction_V1.0.json`
- 完整逐实体步骤下载：[retrace-steps/maps/Junction_V1.0.md](/retrace-steps/maps/Junction_V1.0.md)

## 第 1 步：准备空白工作区

1. 打开空白工作区，确认状态栏为 `Drawing` 且 `Entities: 0`。
2. 在设置中关闭网格吸附（`snapEnabled=false`、`gridEnabled=false`），避免 0.25 m 级锚点被吸附改写。
3. 把视野对准配方 bounds：西南 (0.00008582, -0.00347059)，东北 (0.00503296, 0.00152316)。

## 第 2 步：画车道

- 共 251 条，宽度分布：3.25 m × 2，3.50 m × 113，3.75 m × 136；方向：FORWARD × 251。
- 每条 lane 操作：点击 **Lane** → 设置 Direction/Lanes/Lane width → 点击 **Draw Bezier** → 依次单击锚点 → 按 **Enter** 提交。
- 共 251 条，逐条坐标超过页面可读范围；下表列出每条 lane 的选项与锚点数，完整坐标见 [完整步骤](/retrace-steps/maps/Junction_V1.0.md)。

| lane | 宽度 (m) | 方向 | 锚点数 | 所属 road |
| --- | ---: | --- | ---: | --- |
| lane_1 | 3.50 | FORWARD | 2 | road_1 |
| lane_2 | 3.50 | FORWARD | 2 | road_2 |
| lane_3 | 3.50 | FORWARD | 2 | road_3 |
| lane_4 | 3.50 | FORWARD | 2 | road_4 |
| lane_5 | 3.50 | FORWARD | 2 | road_5 |
| lane_6 | 3.50 | FORWARD | 2 | road_6 |
| lane_7 | 3.75 | FORWARD | 2 | road_7 |
| lane_8 | 3.75 | FORWARD | 2 | road_8 |
| lane_9 | 3.75 | FORWARD | 7 | road_9 |
| lane_10 | 3.75 | FORWARD | 2 | road_10 |
| lane_11 | 3.75 | FORWARD | 9 | road_11 |
| lane_12 | 3.75 | FORWARD | 7 | road_12 |
| lane_13 | 3.50 | FORWARD | 2 | road_13 |
| lane_14 | 3.75 | FORWARD | 9 | road_14 |
| lane_15 | 3.75 | FORWARD | 7 | road_15 |
| lane_16 | 3.50 | FORWARD | 2 | road_16 |
| lane_17 | 3.75 | FORWARD | 9 | road_17 |
| lane_18 | 3.75 | FORWARD | 2 | road_18 |
| lane_19 | 3.75 | FORWARD | 7 | road_19 |
| lane_20 | 3.75 | FORWARD | 9 | road_20 |
| lane_21 | 3.75 | FORWARD | 2 | road_21 |
| lane_22 | 3.75 | FORWARD | 2 | road_22 |
| lane_23 | 3.75 | FORWARD | 4 | road_23 |
| lane_24 | 3.75 | FORWARD | 2 | road_24 |
| lane_25 | 3.75 | FORWARD | 2 | road_25 |
| lane_26 | 3.75 | FORWARD | 2 | road_26 |
| lane_27 | 3.75 | FORWARD | 9 | road_27 |
| lane_28 | 3.75 | FORWARD | 8 | road_28 |
| lane_29 | 3.75 | FORWARD | 9 | road_29 |
| lane_30 | 3.75 | FORWARD | 9 | road_30 |
| lane_31 | 3.75 | FORWARD | 2 | road_31 |
| lane_32 | 3.75 | FORWARD | 2 | road_32 |
| lane_33 | 3.50 | FORWARD | 2 | road_33 |
| lane_34 | 3.50 | FORWARD | 2 | road_34 |
| lane_35 | 3.50 | FORWARD | 2 | road_35 |
| lane_36 | 3.50 | FORWARD | 2 | road_36 |
| lane_37 | 3.50 | FORWARD | 2 | road_36 |
| lane_38 | 3.50 | FORWARD | 2 | road_35 |
| lane_39 | 3.50 | FORWARD | 4 | road_37 |
| lane_40 | 3.50 | FORWARD | 2 | road_38 |
| lane_41 | 3.50 | FORWARD | 2 | road_39 |
| lane_42 | 3.50 | FORWARD | 4 | road_40 |
| lane_43 | 3.50 | FORWARD | 2 | road_41 |
| lane_44 | 3.50 | FORWARD | 2 | road_42 |
| lane_45 | 3.50 | FORWARD | 2 | road_41 |
| lane_46 | 3.50 | FORWARD | 2 | road_42 |
| lane_47 | 3.50 | FORWARD | 2 | road_43 |
| lane_48 | 3.50 | FORWARD | 2 | road_44 |
| lane_49 | 3.50 | FORWARD | 2 | road_44 |
| lane_50 | 3.50 | FORWARD | 2 | road_43 |
| lane_51 | 3.50 | FORWARD | 2 | road_45 |
| lane_52 | 3.50 | FORWARD | 2 | road_46 |
| lane_53 | 3.50 | FORWARD | 2 | road_46 |
| lane_54 | 3.50 | FORWARD | 2 | road_45 |
| lane_55 | 3.50 | FORWARD | 2 | road_47 |
| lane_56 | 3.75 | FORWARD | 9 | road_48 |
| lane_57 | 3.75 | FORWARD | 9 | road_49 |
| lane_58 | 3.50 | FORWARD | 9 | road_50 |
| lane_59 | 3.50 | FORWARD | 9 | road_51 |
| lane_60 | 3.50 | FORWARD | 2 | road_52 |
| lane_61 | 3.50 | FORWARD | 9 | road_53 |
| lane_62 | 3.75 | FORWARD | 9 | road_54 |
| lane_63 | 3.50 | FORWARD | 9 | road_55 |
| lane_64 | 3.50 | FORWARD | 9 | road_56 |
| lane_65 | 3.75 | FORWARD | 9 | road_57 |
| lane_66 | 3.75 | FORWARD | 9 | road_58 |
| lane_67 | 3.50 | FORWARD | 2 | road_59 |
| lane_68 | 3.50 | FORWARD | 9 | road_60 |
| lane_69 | 3.50 | FORWARD | 9 | road_61 |
| lane_70 | 3.75 | FORWARD | 9 | road_62 |
| lane_71 | 3.75 | FORWARD | 9 | road_63 |
| lane_72 | 3.50 | FORWARD | 2 | road_64 |
| lane_73 | 3.75 | FORWARD | 9 | road_65 |
| lane_74 | 3.75 | FORWARD | 9 | road_66 |
| lane_75 | 3.50 | FORWARD | 4 | road_67 |
| lane_76 | 3.50 | FORWARD | 4 | road_68 |
| lane_77 | 3.50 | FORWARD | 2 | road_69 |
| lane_78 | 3.50 | FORWARD | 4 | road_70 |
| lane_79 | 3.50 | FORWARD | 2 | road_71 |
| lane_80 | 3.50 | FORWARD | 2 | road_72 |
| lane_81 | 3.75 | FORWARD | 2 | road_73 |
| lane_82 | 3.75 | FORWARD | 4 | road_74 |
| lane_83 | 3.50 | FORWARD | 2 | road_75 |
| lane_84 | 3.50 | FORWARD | 4 | road_76 |
| lane_85 | 3.50 | FORWARD | 2 | road_77 |
| lane_86 | 3.50 | FORWARD | 2 | road_78 |
| lane_87 | 3.50 | FORWARD | 2 | road_78 |
| lane_88 | 3.50 | FORWARD | 2 | road_79 |
| lane_89 | 3.50 | FORWARD | 2 | road_79 |
| lane_90 | 3.50 | FORWARD | 2 | road_80 |
| lane_91 | 3.50 | FORWARD | 2 | road_81 |
| lane_92 | 3.50 | FORWARD | 2 | road_81 |
| lane_93 | 3.50 | FORWARD | 2 | road_80 |
| lane_94 | 3.75 | FORWARD | 2 | road_82 |
| lane_95 | 3.25 | FORWARD | 2 | road_83 |
| lane_96 | 3.50 | FORWARD | 2 | road_83 |
| lane_97 | 3.75 | FORWARD | 9 | road_84 |
| lane_98 | 3.75 | FORWARD | 2 | road_85 |
| lane_99 | 3.75 | FORWARD | 9 | road_86 |
| lane_100 | 3.75 | FORWARD | 9 | road_87 |
| lane_101 | 3.75 | FORWARD | 9 | road_88 |
| lane_102 | 3.50 | FORWARD | 9 | road_89 |
| lane_103 | 3.50 | FORWARD | 2 | road_90 |
| lane_104 | 3.50 | FORWARD | 4 | road_91 |
| lane_105 | 3.50 | FORWARD | 9 | road_92 |
| lane_106 | 3.50 | FORWARD | 9 | road_93 |
| lane_107 | 3.75 | FORWARD | 9 | road_94 |
| lane_108 | 3.50 | FORWARD | 9 | road_95 |
| lane_109 | 3.50 | FORWARD | 4 | road_96 |
| lane_110 | 3.50 | FORWARD | 2 | road_97 |
| lane_111 | 3.50 | FORWARD | 9 | road_98 |
| lane_112 | 3.50 | FORWARD | 9 | road_99 |
| lane_113 | 3.50 | FORWARD | 9 | road_100 |
| lane_114 | 3.50 | FORWARD | 9 | road_101 |
| lane_115 | 3.25 | FORWARD | 2 | road_102 |
| lane_116 | 3.50 | FORWARD | 4 | road_103 |
| lane_117 | 3.50 | FORWARD | 9 | road_104 |
| lane_118 | 3.75 | FORWARD | 2 | road_105 |
| lane_119 | 3.75 | FORWARD | 2 | road_106 |
| lane_120 | 3.75 | FORWARD | 9 | road_107 |
| lane_121 | 3.75 | FORWARD | 8 | road_108 |
| lane_122 | 3.75 | FORWARD | 2 | road_109 |
| lane_123 | 3.75 | FORWARD | 2 | road_110 |
| lane_124 | 3.75 | FORWARD | 2 | road_111 |
| lane_125 | 3.75 | FORWARD | 3 | road_112 |
| lane_126 | 3.75 | FORWARD | 3 | road_113 |
| lane_127 | 3.75 | FORWARD | 2 | road_114 |
| lane_128 | 3.75 | FORWARD | 2 | road_115 |
| lane_129 | 3.75 | FORWARD | 7 | road_116 |
| lane_130 | 3.75 | FORWARD | 8 | road_117 |
| lane_131 | 3.75 | FORWARD | 5 | road_118 |
| lane_132 | 3.75 | FORWARD | 2 | road_119 |
| lane_133 | 3.75 | FORWARD | 9 | road_120 |
| lane_134 | 3.75 | FORWARD | 2 | road_121 |
| lane_135 | 3.50 | FORWARD | 2 | road_122 |
| lane_136 | 3.50 | FORWARD | 2 | road_123 |
| lane_137 | 3.50 | FORWARD | 2 | road_124 |
| lane_138 | 3.50 | FORWARD | 2 | road_125 |
| lane_139 | 3.50 | FORWARD | 2 | road_125 |
| lane_140 | 3.50 | FORWARD | 2 | road_126 |
| lane_141 | 3.50 | FORWARD | 2 | road_126 |
| lane_142 | 3.50 | FORWARD | 2 | road_123 |
| lane_143 | 3.50 | FORWARD | 2 | road_127 |
| lane_144 | 3.75 | FORWARD | 2 | road_128 |
| lane_145 | 3.50 | FORWARD | 2 | road_129 |
| lane_146 | 3.75 | FORWARD | 9 | road_130 |
| lane_147 | 3.50 | FORWARD | 9 | road_131 |
| lane_148 | 3.50 | FORWARD | 9 | road_132 |
| lane_149 | 3.50 | FORWARD | 9 | road_133 |
| lane_150 | 3.75 | FORWARD | 2 | road_134 |
| lane_151 | 3.75 | FORWARD | 9 | road_135 |
| lane_152 | 3.75 | FORWARD | 9 | road_136 |
| lane_153 | 3.50 | FORWARD | 2 | road_137 |
| lane_154 | 3.75 | FORWARD | 2 | road_138 |
| lane_155 | 3.50 | FORWARD | 4 | road_139 |
| lane_156 | 3.50 | FORWARD | 2 | road_140 |
| lane_157 | 3.50 | FORWARD | 2 | road_141 |
| lane_158 | 3.50 | FORWARD | 4 | road_142 |
| lane_159 | 3.50 | FORWARD | 2 | road_143 |
| lane_160 | 3.50 | FORWARD | 4 | road_144 |
| lane_161 | 3.50 | FORWARD | 2 | road_145 |
| lane_162 | 3.50 | FORWARD | 2 | road_146 |
| lane_163 | 3.50 | FORWARD | 2 | road_147 |
| lane_164 | 3.50 | FORWARD | 2 | road_146 |
| lane_165 | 3.50 | FORWARD | 2 | road_147 |
| lane_166 | 3.50 | FORWARD | 9 | road_148 |
| lane_167 | 3.50 | FORWARD | 9 | road_149 |
| lane_168 | 3.50 | FORWARD | 9 | road_150 |
| lane_169 | 3.50 | FORWARD | 9 | road_151 |
| lane_170 | 3.50 | FORWARD | 2 | road_152 |
| lane_171 | 3.50 | FORWARD | 9 | road_153 |
| lane_172 | 3.50 | FORWARD | 9 | road_154 |
| lane_173 | 3.50 | FORWARD | 2 | road_152 |
| lane_174 | 3.50 | FORWARD | 2 | road_155 |
| lane_175 | 3.50 | FORWARD | 4 | road_156 |
| lane_176 | 3.50 | FORWARD | 4 | road_157 |
| lane_177 | 3.50 | FORWARD | 9 | road_158 |
| lane_178 | 3.50 | FORWARD | 9 | road_159 |
| lane_179 | 3.75 | FORWARD | 2 | road_160 |
| lane_180 | 3.75 | FORWARD | 2 | road_161 |
| lane_181 | 3.75 | FORWARD | 2 | road_162 |
| lane_182 | 3.75 | FORWARD | 9 | road_163 |
| lane_183 | 3.75 | FORWARD | 9 | road_164 |
| lane_184 | 3.75 | FORWARD | 2 | road_165 |
| lane_185 | 3.75 | FORWARD | 2 | road_166 |
| lane_186 | 3.75 | FORWARD | 2 | road_167 |
| lane_187 | 3.75 | FORWARD | 2 | road_168 |
| lane_188 | 3.75 | FORWARD | 9 | road_169 |
| lane_189 | 3.75 | FORWARD | 9 | road_170 |
| lane_190 | 3.75 | FORWARD | 10 | road_171 |
| lane_191 | 3.75 | FORWARD | 11 | road_172 |
| lane_192 | 3.75 | FORWARD | 2 | road_173 |
| lane_193 | 3.75 | FORWARD | 2 | road_174 |
| lane_194 | 3.75 | FORWARD | 2 | road_175 |
| lane_195 | 3.75 | FORWARD | 2 | road_176 |
| lane_196 | 3.75 | FORWARD | 9 | road_177 |
| lane_197 | 3.75 | FORWARD | 9 | road_178 |
| lane_198 | 3.75 | FORWARD | 9 | road_179 |
| lane_199 | 3.75 | FORWARD | 9 | road_180 |
| lane_200 | 3.75 | FORWARD | 9 | road_181 |
| lane_201 | 3.75 | FORWARD | 9 | road_182 |
| lane_202 | 3.50 | FORWARD | 2 | road_183 |
| lane_203 | 3.50 | FORWARD | 2 | road_184 |
| lane_204 | 3.75 | FORWARD | 9 | road_185 |
| lane_205 | 3.75 | FORWARD | 9 | road_186 |
| lane_206 | 3.75 | FORWARD | 2 | road_187 |
| lane_207 | 3.75 | FORWARD | 2 | road_188 |
| lane_208 | 3.75 | FORWARD | 11 | road_189 |
| lane_209 | 3.75 | FORWARD | 13 | road_190 |
| lane_210 | 3.75 | FORWARD | 9 | road_191 |
| lane_211 | 3.75 | FORWARD | 9 | road_192 |
| lane_212 | 3.75 | FORWARD | 9 | road_193 |
| lane_213 | 3.75 | FORWARD | 10 | road_194 |
| lane_214 | 3.75 | FORWARD | 2 | road_195 |
| lane_215 | 3.75 | FORWARD | 2 | road_196 |
| lane_216 | 3.75 | FORWARD | 2 | road_197 |
| lane_217 | 3.75 | FORWARD | 2 | road_198 |
| lane_218 | 3.75 | FORWARD | 4 | road_199 |
| lane_219 | 3.75 | FORWARD | 2 | road_200 |
| lane_220 | 3.75 | FORWARD | 2 | road_201 |
| lane_221 | 3.75 | FORWARD | 4 | road_202 |
| lane_222 | 3.75 | FORWARD | 9 | road_203 |
| lane_223 | 3.75 | FORWARD | 9 | road_204 |
| lane_224 | 3.75 | FORWARD | 2 | road_205 |
| lane_225 | 3.75 | FORWARD | 2 | road_206 |
| lane_226 | 3.75 | FORWARD | 9 | road_207 |
| lane_227 | 3.75 | FORWARD | 9 | road_208 |
| lane_228 | 3.75 | FORWARD | 11 | road_209 |
| lane_229 | 3.75 | FORWARD | 12 | road_210 |
| lane_230 | 3.75 | FORWARD | 17 | road_211 |
| lane_231 | 3.75 | FORWARD | 17 | road_212 |
| lane_232 | 3.75 | FORWARD | 9 | road_213 |
| lane_233 | 3.75 | FORWARD | 9 | road_214 |
| lane_234 | 3.75 | FORWARD | 9 | road_215 |
| lane_235 | 3.75 | FORWARD | 9 | road_216 |
| lane_236 | 3.75 | FORWARD | 2 | road_217 |
| lane_237 | 3.75 | FORWARD | 2 | road_218 |
| lane_238 | 3.75 | FORWARD | 2 | road_219 |
| lane_239 | 3.75 | FORWARD | 2 | road_220 |
| lane_240 | 3.75 | FORWARD | 9 | road_221 |
| lane_241 | 3.75 | FORWARD | 8 | road_222 |
| lane_242 | 3.75 | FORWARD | 9 | road_223 |
| lane_243 | 3.75 | FORWARD | 9 | road_224 |
| lane_244 | 3.75 | FORWARD | 2 | road_225 |
| lane_245 | 3.75 | FORWARD | 2 | road_226 |
| lane_246 | 3.75 | FORWARD | 2 | road_227 |
| lane_247 | 3.75 | FORWARD | 2 | road_228 |
| lane_248 | 3.75 | FORWARD | 9 | road_229 |
| lane_249 | 3.75 | FORWARD | 8 | road_230 |
| lane_250 | 3.75 | FORWARD | 2 | road_231 |
| lane_251 | 3.75 | FORWARD | 2 | road_232 |

## 第 3 步：画多边形

- 计数：crosswalk × 28。
- 操作：点击对应元素按钮 → **Draw Polygon** → 依次单击顶点 → **Enter**。junction/crosswalk/pncJunction/clearArea/area 自动闭合；parkingSpace 保持 4 点开放环。
- `crosswalk_1`（4 点）：`(0.00145829, -0.00002676) (0.00143258, -0.00002705) (0.00143171, 0.00005089) (0.00145741, 0.00005118)`
- `crosswalk_2`（4 点）：`(0.00127350, -0.00009750) (0.00127328, -0.00012276) (0.00136910, -0.00012358) (0.00136931, -0.00009833)`
- `crosswalk_3`（4 点）：`(0.00117623, -0.00002657) (0.00120337, -0.00002671) (0.00120379, 0.00005443) (0.00117664, 0.00005457)`
- `crosswalk_4`（4 点）：`(0.00127397, 0.00014800) (0.00127410, 0.00011819) (0.00136293, 0.00011860) (0.00136279, 0.00014841)`
- `crosswalk_5`（4 点）：`(0.00142704, -0.00211577) (0.00145095, -0.00211587) (0.00145130, -0.00203771) (0.00142738, -0.00203761)`
- `crosswalk_6`（4 点）：`(0.00118026, -0.00203470) (0.00120903, -0.00203457) (0.00120938, -0.00211553) (0.00118061, -0.00211565)`
- `crosswalk_7`（4 点）：`(0.00127913, -0.00193422) (0.00127939, -0.00196248) (0.00135793, -0.00196174) (0.00135767, -0.00193347)`
- `crosswalk_8`（4 点）：`(0.00127793, -0.00218425) (0.00127771, -0.00220730) (0.00135231, -0.00220804) (0.00135253, -0.00218499)`
- `crosswalk_9`（4 点）：`(0.00326402, -0.00005868) (0.00329820, -0.00005889) (0.00329908, 0.00008757) (0.00326490, 0.00008777)`
- `crosswalk_10`（4 点）：`(0.00341114, -0.00021561) (0.00341114, -0.00018002) (0.00355779, -0.00018002) (0.00355779, -0.00021561)`
- `crosswalk_11`（4 点）：`(0.00370789, -0.00005770) (0.00367323, -0.00005733) (0.00367468, 0.00008055) (0.00370934, 0.00008018)`
- `crosswalk_12`（4 点）：`(0.00341316, 0.00023753) (0.00341294, 0.00020033) (0.00355343, 0.00019950) (0.00355365, 0.00023669)`
- `crosswalk_13`（4 点）：`(0.00379420, -0.00214389) (0.00375842, -0.00214402) (0.00375801, -0.00203556) (0.00379379, -0.00203542)`
- `crosswalk_14`（4 点）：`(0.00344874, -0.00179650) (0.00344806, -0.00182837) (0.00356362, -0.00183085) (0.00356429, -0.00179898)`
- `crosswalk_15`（4 点）：`(0.00325217, -0.00211741) (0.00328435, -0.00211670) (0.00328517, -0.00203473) (0.00325186, -0.00203439)`
- `crosswalk_16`（4 点）：`(0.00344866, -0.00234634) (0.00344886, -0.00230949) (0.00359855, -0.00231032) (0.00359834, -0.00234717)`
- `crosswalk_17`（4 点）：`(0.00027989, -0.00002847) (0.00024975, -0.00002783) (0.00025148, 0.00005556) (0.00028163, 0.00005493)`
- `crosswalk_18`（4 点）：`(0.00011003, 0.00014864) (0.00010824, 0.00012511) (0.00019337, 0.00012677) (0.00019292, 0.00015036)`
- `crosswalk_19`（4 点）：`(0.00018870, -0.00008790) (0.00018895, -0.00006223) (0.00010547, -0.00006140) (0.00010522, -0.00008707)`
- `crosswalk_20`（4 点）：`(0.00027617, -0.00212112) (0.00024978, -0.00212098) (0.00025027, -0.00203158) (0.00027666, -0.00203172)`
- `crosswalk_21`（4 点）：`(0.00008875, -0.00218041) (0.00008829, -0.00220939) (0.00018196, -0.00220742) (0.00018136, -0.00217845)`
- `crosswalk_22`（4 点）：`(0.00008582, -0.00191075) (0.00008634, -0.00193825) (0.00018977, -0.00193629) (0.00018926, -0.00190879)`
- `crosswalk_23`（4 点）：`(0.00489599, -0.00180478) (0.00489642, -0.00184352) (0.00502073, -0.00184214) (0.00502031, -0.00180339)`
- `crosswalk_24`（4 点）：`(0.00500447, -0.00235972) (0.00500374, -0.00232447) (0.00490416, -0.00232654) (0.00490488, -0.00236180)`
- `crosswalk_25`（4 点）：`(0.00470154, -0.00215613) (0.00474344, -0.00215613) (0.00474344, -0.00203029) (0.00470154, -0.00203029)`
- `crosswalk_26`（4 点）：`(0.00484341, 0.00022284) (0.00484443, 0.00018294) (0.00503296, 0.00018781) (0.00503195, 0.00022770)`
- `crosswalk_27`（4 点）：`(0.00484189, -0.00016442) (0.00484153, -0.00019764) (0.00502039, -0.00019959) (0.00502075, -0.00016637)`
- `crosswalk_28`（4 点）：`(0.00462024, -0.00006581) (0.00466607, -0.00006616) (0.00466722, 0.00008945) (0.00462140, 0.00008979)`

## 第 4 步：画线状实体

- 计数：signal × 21。
- 操作：点击对应元素按钮 → **Draw Polyline** → 依次单击端点 → **Enter**。
- `signal_1`（2 点）：`(0.00146325, 0.00000942) (0.00146209, 0.00004912)`
- `signal_2`（2 点）：`(0.00117201, 0.00001677) (0.00117259, -0.00002058)`
- `signal_3`（2 点）：`(0.00132142, 0.00015377) (0.00128153, 0.00015377)`
- `signal_4`（2 点）：`(0.00131813, -0.00012692) (0.00135561, -0.00012781)`
- `signal_5`（2 点）：`(0.00371290, 0.00000821) (0.00371290, 0.00007644)`
- `signal_6`（2 点）：`(0.00348692, 0.00024385) (0.00341564, 0.00024473)`
- `signal_7`（2 点）：`(0.00325299, 0.00001458) (0.00325265, -0.00005450)`
- `signal_8`（2 点）：`(0.00348253, -0.00021866) (0.00355184, -0.00021949)`
- `signal_9`（2 点）：`(0.00352113, -0.00235259) (0.00359124, -0.00235347)`
- `signal_10`（2 点）：`(0.00380112, -0.00208232) (0.00380153, -0.00203595)`
- `signal_11`（2 点）：`(0.00349786, -0.00178983) (0.00345590, -0.00178983)`
- `signal_12`（2 点）：`(0.00324509, -0.00207004) (0.00324550, -0.00210565)`
- `signal_13`（2 点）：`(0.00011186, 0.00015603) (0.00015284, 0.00015554)`
- `signal_14`（2 点）：`(0.00014455, -0.00009349) (0.00018602, -0.00009546)`
- `signal_15`（2 点）：`(0.00028506, 0.00001310) (0.00028604, 0.00005190)`
- `signal_16`（2 点）：`(0.00494565, -0.00179072) (0.00490246, -0.00178990)`
- `signal_17`（2 点）：`(0.00469094, -0.00207536) (0.00469175, -0.00214509)`
- `signal_18`（2 点）：`(0.00494759, -0.00236845) (0.00499429, -0.00236914)`
- `signal_19`（2 点）：`(0.00459858, 0.00001560) (0.00460064, -0.00005285)`
- `signal_20`（2 点）：`(0.00492856, -0.00021389) (0.00500266, -0.00021389)`
- `signal_21`（2 点）：`(0.00494525, 0.00023839) (0.00486826, 0.00023723)`

## 第 5 步：创建 Road 并拖入车道

打开 Layers 面板，按顺序点击 **Road** 创建 `road_1…`；多 section 的道路在 Inspector 中点击 **Add section**；把对应 `lane_i` 行拖到 `road_k` 的 section 行上。
- 共 232 条 road，完整 section 分组见 [完整步骤](/retrace-steps/maps/Junction_V1.0.md)。

## 导出与回读

1. 菜单 `File → Export base_map txt`。
2. 在 **Choose Coordinate System** 中点击 **Custom PROJ**，粘贴 `+proj=tmerc +lat_0=0 +lon_0=0 +k=1 +x_0=0 +y_0=0 +datum=WGS84 +units=m +no_defs`，点击 **Use this projection**。
3. 下载 `apollo-map-*.txt` 后，菜单 `File → Import Apollo Map` 重新导入，核对状态栏计数。

## 自动化测试

```bash
DRAW_RETRACE_MAP=Junction_V1.0 PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "Junction_V1.0:"
```
