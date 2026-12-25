---
title: 从空白重绘 Xh_2026_contest
description: 把 Xh_2026_contest 下采样到 0.25 m 后从空白工作区按步骤重绘并导出回读。
---

# 从空白重绘 `Xh_2026_contest`（0.25 m 下采样）

- 源文件：`assets/map_data/Xh_2026_contest/base_map.bin`
- 投影：`+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`（UTM 50N）
- 实体：lane 560（可绘制 552，退化 <5 cm 跳过 8） / road 439 / polygon 87 / line 32（overlap 由工具自动派生）
- 抽稀：lane 点 44293 → 1794（−95.9%）；多边形点 397 → 353；线状点 64 → 64
- 配方：`tests/e2e/fixtures/draw-recipes/maps/Xh_2026_contest.json`
- 完整逐实体步骤下载：[retrace-steps/maps/Xh_2026_contest.md](/retrace-steps/maps/Xh_2026_contest.md)

## 第 1 步：准备空白工作区

1. 打开空白工作区，确认状态栏为 `Drawing` 且 `Entities: 0`。
2. 在设置中关闭网格吸附（`snapEnabled=false`、`gridEnabled=false`），避免 0.25 m 级锚点被吸附改写。
3. 把视野对准配方 bounds：西南 (116.09935618, 40.08515106)，东北 (116.11414100, 40.09329208)。

## 第 2 步：画车道

- 共 560 条，宽度分布：3.00 m × 2，3.50 m × 2，3.75 m × 556；方向：FORWARD × 560。
- 每条 lane 操作：点击 **Lane** → 设置 Direction/Lanes/Lane width → 点击 **Draw Bezier** → 依次单击锚点 → 按 **Enter** 提交。
- 共 560 条，逐条坐标超过页面可读范围；下表列出每条 lane 的选项与锚点数，完整坐标见 [完整步骤](/retrace-steps/maps/Xh_2026_contest.md)。

| lane | 宽度 (m) | 方向 | 锚点数 | 所属 road |
| --- | ---: | --- | ---: | --- |
| lane_1 | 3.75 | FORWARD | 2 | road_1 |
| lane_2 | 3.75 | FORWARD | 2 | road_2 |
| lane_3 | 3.75 | FORWARD | 2 | road_3 |
| lane_4 | 3.75 | FORWARD | 2 | road_4 |
| lane_5 | 3.75 | FORWARD | 2 | road_5 |
| lane_6 | 3.75 | FORWARD | 2 | road_6 |
| lane_7 | 3.75 | FORWARD | 2 | road_7 |
| lane_8 | 3.75 | FORWARD | 2 | road_8 |
| lane_9 | 3.75 | FORWARD | 2 | road_9 |
| lane_10 | 3.75 | FORWARD | 2 | road_9 |
| lane_11 | 3.75 | FORWARD | 2 | road_10 |
| lane_12 | 3.75 | FORWARD | 2 | road_11 |
| lane_13 | 3.75 | FORWARD | 2 | road_12 |
| lane_14 | 3.75 | FORWARD | 5 | road_13 |
| lane_15 | 3.75 | FORWARD | 5 | road_14 |
| lane_16 | 3.75 | FORWARD | 2 | road_15 |
| lane_17 | 3.75 | FORWARD | 2 | road_16 |
| lane_18 | 3.75 | FORWARD | 2 | road_17 |
| lane_19 | 3.75 | FORWARD | 2 | road_18 |
| lane_20 | 3.75 | FORWARD | 2 | road_19 |
| lane_21 | 3.75 | FORWARD | 2 | road_20 |
| lane_22 | 3.75 | FORWARD | 2 | road_21 |
| lane_23 | 3.75 | FORWARD | 2 | road_22 |
| lane_24 | 3.75 | FORWARD | 2 | road_23 |
| lane_25 | 3.75 | FORWARD | 2 | road_24 |
| lane_26 | 3.75 | FORWARD | 2 | road_25 |
| lane_27 | 3.75 | FORWARD | 2 | road_24 |
| lane_28 | 3.75 | FORWARD | 2 | road_25 |
| lane_29 | 3.75 | FORWARD | 2 | road_26 |
| lane_30 | 3.75 | FORWARD | 2 | road_27 |
| lane_31 | 3.75 | FORWARD | 2 | road_27 |
| lane_32 | 3.75 | FORWARD | 2 | road_28 |
| lane_33 | 3.75 | FORWARD | 2 | road_28 |
| lane_34 | 3.75 | FORWARD | 2 | road_29 |
| lane_35 | 3.75 | FORWARD | 2 | road_30 |
| lane_36 | 3.75 | FORWARD | 3 | road_31 |
| lane_37 | 3.75 | FORWARD | 2 | road_32 |
| lane_38 | 3.75 | FORWARD | 2 | road_33 |
| lane_39 | 3.75 | FORWARD | 2 | road_34 |
| lane_40 | 3.75 | FORWARD | 2 | road_32 |
| lane_41 | 3.75 | FORWARD | 2 | road_32 |
| lane_42 | 3.75 | FORWARD | 2 | road_35 |
| lane_43 | 3.75 | FORWARD | 2 | road_35 |
| lane_44 | 3.75 | FORWARD | 2 | road_6 |
| lane_45 | 3.75 | FORWARD | 2 | road_33 |
| lane_46 | 3.75 | FORWARD | 2 | road_36 |
| lane_47 | 3.75 | FORWARD | 2 | road_36 |
| lane_48 | 3.75 | FORWARD | 2 | road_37 |
| lane_49 | 3.75 | FORWARD | 2 | road_37 |
| lane_50 | 3.75 | FORWARD | 2 | road_38 |
| lane_51 | 3.75 | FORWARD | 2 | road_39 |
| lane_52 | 3.75 | FORWARD | 2 | road_40 |
| lane_53 | 3.75 | FORWARD | 2 | road_41 |
| lane_54 | 3.75 | FORWARD | 2 | road_41 |
| lane_55 | 3.75 | FORWARD | 3 | road_42 |
| lane_56 | 3.75 | FORWARD | 4 | road_43 |
| lane_57 | 3.75 | FORWARD | 2 | road_44 |
| lane_58 | 3.75 | FORWARD | 2 | road_45 |
| lane_59 | 3.75 | FORWARD | 2 | road_46 |
| lane_60 | 3.75 | FORWARD | 2 | road_46 |
| lane_61 | 3.75 | FORWARD | 2 | road_47 |
| lane_62 | 3.75 | FORWARD | 2 | road_47 |
| lane_63 | 3.75 | FORWARD | 2 | road_48 |
| lane_64 | 3.75 | FORWARD | 2 | road_48 |
| lane_65 | 3.75 | FORWARD | 2 | road_49 |
| lane_66 | 3.75 | FORWARD | 2 | road_1 |
| lane_67 | 3.75 | FORWARD | 2 | road_50 |
| lane_68 | 3.75 | FORWARD | 2 | road_50 |
| lane_69 | 3.75 | FORWARD | 2 | road_2 |
| lane_70 | 3.75 | FORWARD | 2 | road_51 |
| lane_71 | 3.75 | FORWARD | 2 | road_51 |
| lane_72 | 3.75 | FORWARD | 2 | road_52 |
| lane_73 | 3.75 | FORWARD | 2 | road_52 |
| lane_74 | 3.75 | FORWARD | 2 | road_53 |
| lane_75 | 3.75 | FORWARD | 2 | road_53 |
| lane_76 | 3.75 | FORWARD | 2 | road_54 |
| lane_77 | 3.75 | FORWARD | 2 | road_54 |
| lane_78 | 3.75 | FORWARD | 2 | road_55 |
| lane_79 | 3.75 | FORWARD | 2 | road_56 |
| lane_80 | 3.75 | FORWARD | 2 | road_57 |
| lane_81 | 3.75 | FORWARD | 2 | road_58 |
| lane_82 | 3.75 | FORWARD | 2 | road_59 |
| lane_83 | 3.75 | FORWARD | 2 | road_60 |
| lane_84 | 3.75 | FORWARD | 2 | road_61 |
| lane_85 | 3.75 | FORWARD | 2 | road_62 |
| lane_86 | 3.75 | FORWARD | 2 | road_63 |
| lane_87 | 3.75 | FORWARD | 2 | road_64 |
| lane_88 | 3.75 | FORWARD | 2 | road_64 |
| lane_89 | 3.75 | FORWARD | 2 | road_65 |
| lane_90 | 3.75 | FORWARD | 2 | road_66 |
| lane_91 | 3.75 | FORWARD | 2 | road_67 |
| lane_92 | 3.75 | FORWARD | 2 | road_68 |
| lane_93 | 3.75 | FORWARD | 2 | road_68 |
| lane_94 | 3.75 | FORWARD | 2 | road_62 |
| lane_95 | 3.75 | FORWARD | 2 | road_69 |
| lane_96 | 3.75 | FORWARD | 2 | road_70 |
| lane_97 | 3.75 | FORWARD | 2 | road_71 |
| lane_98 | 3.75 | FORWARD | 2 | road_72 |
| lane_99 | 3.75 | FORWARD | 2 | road_73 |
| lane_100 | 3.75 | FORWARD | 2 | road_74 |
| lane_101 | 3.75 | FORWARD | 2 | road_75 |
| lane_102 | 3.75 | FORWARD | 2 | road_76 |
| lane_103 | 3.75 | FORWARD | 2 | road_77 |
| lane_104 | 3.75 | FORWARD | 7 | road_78 |
| lane_105 | 3.75 | FORWARD | 5 | road_79 |
| lane_106 | 3.75 | FORWARD | 8 | road_80 |
| lane_107 | 3.75 | FORWARD | 2 | road_81 |
| lane_108 | 3.75 | FORWARD | 2 | road_82 |
| lane_109 | 3.75 | FORWARD | 8 | road_83 |
| lane_110 | 3.75 | FORWARD | 8 | road_84 |
| lane_111 | 3.75 | FORWARD | 7 | road_85 |
| lane_112 | 3.75 | FORWARD | 2 | road_86 |
| lane_113 | 3.75 | FORWARD | 2 | road_86 |
| lane_114 | 3.75 | FORWARD | 2 | road_87 |
| lane_115 | 3.75 | FORWARD | 2 | road_88 |
| lane_116 | 3.75 | FORWARD | 2 | road_88 |
| lane_117 | 3.75 | FORWARD | 2 | road_89 |
| lane_118 | 3.75 | FORWARD | 2 | road_89 |
| lane_119 | 3.75 | FORWARD | 2 | road_90 |
| lane_120 | 3.75 | FORWARD | 2 | road_91 |
| lane_121 | 3.75 | FORWARD | 2 | road_92 |
| lane_122 | 3.75 | FORWARD | 7 | road_93 |
| lane_123 | 3.75 | FORWARD | 6 | road_94 |
| lane_124 | 3.75 | FORWARD | 5 | road_95 |
| lane_125 | 3.75 | FORWARD | 5 | road_96 |
| lane_126 | 3.75 | FORWARD | 5 | road_97 |
| lane_127 | 3.75 | FORWARD | 9 | road_98 |
| lane_128 | 3.75 | FORWARD | 7 | road_99 |
| lane_129 | 3.75 | FORWARD | 5 | road_100 |
| lane_130 | 3.75 | FORWARD | 5 | road_101 |
| lane_131 | 3.75 | FORWARD | 5 | road_102 |
| lane_132 | 3.75 | FORWARD | 5 | road_103 |
| lane_133 | 3.75 | FORWARD | 2 | road_104 |
| lane_134 | 3.75 | FORWARD | 2 | road_105 |
| lane_135 | 3.75 | FORWARD | 2 | road_106 |
| lane_136 | 3.75 | FORWARD | 2 | road_107 |
| lane_137 | 3.75 | FORWARD | 2 | road_108 |
| lane_138 | 3.75 | FORWARD | 2 | road_109 |
| lane_139 | 3.75 | FORWARD | 2 | road_110 |
| lane_140 | 3.75 | FORWARD | 2 | road_110 |
| lane_141 | 3.75 | FORWARD | 2 | road_111 |
| lane_142 | 3.75 | FORWARD | 2 | road_112 |
| lane_143 | 3.75 | FORWARD | 2 | road_113 |
| lane_144 | 3.75 | FORWARD | 2 | road_113 |
| lane_145 | 3.75 | FORWARD | 5 | road_114 |
| lane_146 | 3.75 | FORWARD | 2 | road_115 |
| lane_147 | 3.75 | FORWARD | 2 | road_116 |
| lane_148 | 3.75 | FORWARD | 2 | road_117 |
| lane_149 | 3.75 | FORWARD | 2 | road_118 |
| lane_150 | 3.75 | FORWARD | 2 | road_119 |
| lane_151 | 3.75 | FORWARD | 2 | road_120 |
| lane_152 | 3.75 | FORWARD | 7 | road_121 |
| lane_153 | 3.75 | FORWARD | 2 | road_122 |
| lane_154 | 3.75 | FORWARD | 2 | road_123 |
| lane_155 | 3.75 | FORWARD | 2 | road_124 |
| lane_156 | 3.75 | FORWARD | 2 | road_124 |
| lane_157 | 3.75 | FORWARD | 2 | road_125 |
| lane_158 | 3.75 | FORWARD | 5 | road_126 |
| lane_159 | 3.75 | FORWARD | 7 | road_127 |
| lane_160 | 3.75 | FORWARD | 2 | road_128 |
| lane_161 | 3.75 | FORWARD | 2 | road_128 |
| lane_162 | 3.75 | FORWARD | 2 | road_129 |
| lane_163 | 3.75 | FORWARD | 2 | road_130 |
| lane_164 | 3.75 | FORWARD | 2 | road_131 |
| lane_165 | 3.75 | FORWARD | 2 | road_132 |
| lane_166 | 3.75 | FORWARD | 2 | road_133 |
| lane_167 | 3.75 | FORWARD | 2 | road_134 |
| lane_168 | 3.75 | FORWARD | 2 | road_135 |
| lane_169 | 3.75 | FORWARD | 2 | road_136 |
| lane_170 | 3.75 | FORWARD | 2 | road_35 |
| lane_171 | 3.75 | FORWARD | 2 | road_137 |
| lane_172 | 3.75 | FORWARD | 2 | road_41 |
| lane_173 | 3.75 | FORWARD | 2 | road_138 |
| lane_174 | 3.75 | FORWARD | 2 | road_139 |
| lane_175 | 3.75 | FORWARD | 9 | road_140 |
| lane_176 | 3.75 | FORWARD | 2 | road_141 |
| lane_177 | 3.75 | FORWARD | 2 | road_142 |
| lane_178 | 3.75 | FORWARD | 2 | road_143 |
| lane_179 | 3.75 | FORWARD | 2 | road_144 |
| lane_180 | 3.75 | FORWARD | 2 | road_145 |
| lane_181 | 3.75 | FORWARD | 2 | road_146 |
| lane_182 | 3.75 | FORWARD | 9 | road_147 |
| lane_183 | 3.75 | FORWARD | 8 | road_148 |
| lane_184 | 3.75 | FORWARD | 2 | road_149 |
| lane_185 | 3.75 | FORWARD | 2 | road_150 |
| lane_186 | 3.75 | FORWARD | 2 | road_151 |
| lane_187 | 3.75 | FORWARD | 9 | road_152 |
| lane_188 | 3.75 | FORWARD | 2 | road_153 |
| lane_189 | 3.75 | FORWARD | 8 | road_154 |
| lane_190 | 3.75 | FORWARD | 2 | road_155 |
| lane_191 | 3.75 | FORWARD | 2 | road_156 |
| lane_192 | 3.75 | FORWARD | 2 | road_157 |
| lane_193 | 3.75 | FORWARD | 9 | road_158 |
| lane_194 | 3.75 | FORWARD | 2 | road_159 |
| lane_195 | 3.75 | FORWARD | 7 | road_160 |
| lane_196 | 3.75 | FORWARD | 5 | road_161 |
| lane_197 | 3.75 | FORWARD | 5 | road_162 |
| lane_198 | 3.75 | FORWARD | 5 | road_163 |
| lane_199 | 3.75 | FORWARD | 2 | road_164 |
| lane_200 | 3.75 | FORWARD | 2 | road_165 |
| lane_201 | 3.75 | FORWARD | 2 | road_166 |
| lane_202 | 3.75 | FORWARD | 6 | road_167 |
| lane_203 | 3.75 | FORWARD | 2 | road_168 |
| lane_204 | 3.75 | FORWARD | 5 | road_169 |
| lane_205 | 3.75 | FORWARD | 2 | road_170 |
| lane_206 | 3.75 | FORWARD | 2 | road_108 |
| lane_207 | 3.75 | FORWARD | 2 | road_111 |
| lane_208 | 3.75 | FORWARD | 2 | road_171 |
| lane_209 | 3.75 | FORWARD | 2 | road_87 |
| lane_210 | 3.75 | FORWARD | 2 | road_172 |
| lane_211 | 3.75 | FORWARD | 2 | road_173 |
| lane_212 | 3.75 | FORWARD | 2 | road_174 |
| lane_213 | 3.75 | FORWARD | 2 | road_175 |
| lane_214 | 3.75 | FORWARD | 2 | road_74 |
| lane_215 | 3.75 | FORWARD | 2 | road_176 |
| lane_216 | 3.75 | FORWARD | 2 | road_75 |
| lane_217 | 3.75 | FORWARD | 2 | road_177 |
| lane_218 | 3.75 | FORWARD | 2 | road_178 |
| lane_219 | 3.75 | FORWARD | 2 | road_178 |
| lane_220 | 3.75 | FORWARD | 2 | road_179 |
| lane_221 | 3.75 | FORWARD | 2 | road_180 |
| lane_222 | 3.75 | FORWARD | 2 | road_112 |
| lane_223 | 3.75 | FORWARD | 2 | road_177 |
| lane_224 | 3.75 | FORWARD | 2 | road_181 |
| lane_225 | 3.75 | FORWARD | 5 | road_182 |
| lane_226 | 3.75 | FORWARD | 2 | road_183 |
| lane_227 | 3.75 | FORWARD | 8 | road_184 |
| lane_228 | 3.75 | FORWARD | 2 | road_185 |
| lane_229 | 3.75 | FORWARD | 2 | road_186 |
| lane_230 | 3.75 | FORWARD | 2 | road_187 |
| lane_231 | 3.75 | FORWARD | 2 | road_188 |
| lane_232 | 3.75 | FORWARD | 2 | road_189 |
| lane_233 | 3.75 | FORWARD | 2 | road_190 |
| lane_234 | 3.75 | FORWARD | 2 | road_191 |
| lane_235 | 3.75 | FORWARD | 2 | road_192 |
| lane_236 | 3.75 | FORWARD | 2 | road_193 |
| lane_237 | 3.75 | FORWARD | 5 | road_194 |
| lane_238 | 3.75 | FORWARD | 5 | road_195 |
| lane_239 | 3.75 | FORWARD | 9 | road_196 |
| lane_240 | 3.75 | FORWARD | 9 | road_197 |
| lane_241 | 3.75 | FORWARD | 9 | road_198 |
| lane_242 | 3.75 | FORWARD | 9 | road_199 |
| lane_243 | 3.75 | FORWARD | 5 | road_200 |
| lane_244 | 3.75 | FORWARD | 2 | road_201 |
| lane_245 | 3.75 | FORWARD | 2 | road_69 |
| lane_246 | 3.75 | FORWARD | 2 | road_202 |
| lane_247 | 3.75 | FORWARD | 2 | road_104 |
| lane_248 | 3.75 | FORWARD | 2 | road_72 |
| lane_249 | 3.75 | FORWARD | 2 | road_125 |
| lane_250 | 3.75 | FORWARD | 2 | road_129 |
| lane_251 | 3.75 | FORWARD | 9 | road_203 |
| lane_252 | 3.75 | FORWARD | 9 | road_204 |
| lane_253 | 3.75 | FORWARD | 8 | road_205 |
| lane_254 | 3.75 | FORWARD | 2 | road_105 |
| lane_255 | 3.75 | FORWARD | 9 | road_206 |
| lane_256 | 3.75 | FORWARD | 9 | road_207 |
| lane_257 | 3.75 | FORWARD | 2 | road_208 |
| lane_258 | 3.75 | FORWARD | 9 | road_209 |
| lane_259 | 3.75 | FORWARD | 9 | road_210 |
| lane_260 | 3.75 | FORWARD | 2 | road_211 |
| lane_261 | 3.75 | FORWARD | 2 | road_212 |
| lane_262 | 3.75 | FORWARD | 2 | road_213 |
| lane_263 | 3.75 | FORWARD | 9 | road_214 |
| lane_264 | 3.75 | FORWARD | 2 | road_215 |
| lane_265 | 3.75 | FORWARD | 2 | road_172 |
| lane_266 | 3.75 | FORWARD | 2 | road_216 |
| lane_267 | 3.75 | FORWARD | 2 | road_217 |
| lane_268 | 3.75 | FORWARD | 2 | road_217 |
| lane_269 | 3.75 | FORWARD | 2 | road_218 |
| lane_270 | 3.75 | FORWARD | 2 | road_219 |
| lane_271 | 3.75 | FORWARD | 2 | road_220 |
| lane_272 | 3.75 | FORWARD | 2 | road_221 |
| lane_273 | 3.75 | FORWARD | 2 | road_222 |
| lane_274 | 3.75 | FORWARD | 9 | road_223 |
| lane_275 | 3.75 | FORWARD | 9 | road_224 |
| lane_276 | 3.75 | FORWARD | 2 | road_225 |
| lane_277 | 3.50 | FORWARD | 2 | road_226 |
| lane_278 | 3.75 | FORWARD | 2 | road_227 |
| lane_279 | 3.00 | FORWARD | 2 | road_228 |
| lane_280 | 3.75 | FORWARD | 2 | road_229 |
| lane_281 | 3.00 | FORWARD | 2 | road_230 |
| lane_282 | 3.75 | FORWARD | 2 | road_226 |
| lane_283 | 3.75 | FORWARD | 2 | road_231 |
| lane_284 | 3.50 | FORWARD | 2 | road_232 |
| lane_285 | 3.75 | FORWARD | 2 | road_233 |
| lane_286 | 3.75 | FORWARD | 8 | road_234 |
| lane_287 | 3.75 | FORWARD | 8 | road_235 |
| lane_288 | 3.75 | FORWARD | 8 | road_236 |
| lane_289 | 3.75 | FORWARD | 8 | road_237 |
| lane_290 | 3.75 | FORWARD | 9 | road_238 |
| lane_291 | 3.75 | FORWARD | 8 | road_239 |
| lane_292 | 3.75 | FORWARD | 2 | road_240 |
| lane_293 | 3.75 | FORWARD | 2 | road_241 |
| lane_294 | 3.75 | FORWARD | 9 | road_242 |
| lane_295 | 3.75 | FORWARD | 2 | road_243 |
| lane_296 | 3.75 | FORWARD | 9 | road_244 |
| lane_297 | 3.75 | FORWARD | 8 | road_245 |
| lane_298 | 3.75 | FORWARD | 9 | road_246 |
| lane_299 | 3.75 | FORWARD | 8 | road_247 |
| lane_300 | 3.75 | FORWARD | 2 | road_248 |
| lane_301 | 3.75 | FORWARD | 8 | road_249 |
| lane_302 | 3.75 | FORWARD | 2 | road_250 |
| lane_303 | 3.75 | FORWARD | 2 | road_251 |
| lane_304 | 3.75 | FORWARD | 2 | road_252 |
| lane_305 | 3.75 | FORWARD | 2 | road_253 |
| lane_306 | 3.75 | FORWARD | 2 | road_254 |
| lane_307 | 3.75 | FORWARD | 9 | road_255 |
| lane_308 | 3.75 | FORWARD | 2 | road_256 |
| lane_309 | 3.75 | FORWARD | 9 | road_257 |
| lane_310 | 3.75 | FORWARD | 2 | road_34 |
| lane_311 | 3.75 | FORWARD | 2 | road_34 |
| lane_312 | 3.75 | FORWARD | 2 | road_258 |
| lane_313 | 3.75 | FORWARD | 2 | road_259 |
| lane_314 | 3.75 | FORWARD | 2 | road_260 |
| lane_315 | 3.75 | FORWARD | 2 | road_261 |
| lane_316 | 3.75 | FORWARD | 2 | road_262 |
| lane_317 | 3.75 | FORWARD | 2 | road_263 |
| lane_318 | 3.75 | FORWARD | 2 | road_263 |
| lane_319 | 3.75 | FORWARD | 2 | road_263 |
| lane_320 | 3.75 | FORWARD | 2 | road_264 |
| lane_321 | 3.75 | FORWARD | 2 | road_265 |
| lane_322 | 3.75 | FORWARD | 2 | road_266 |
| lane_323 | 3.75 | FORWARD | 9 | road_267 |
| lane_324 | 3.75 | FORWARD | 9 | road_268 |
| lane_325 | 3.75 | FORWARD | 2 | road_269 |
| lane_326 | 3.75 | FORWARD | 2 | road_270 |
| lane_327 | 3.75 | FORWARD | 2 | road_225 |
| lane_328 | 3.75 | FORWARD | 2 | road_271 |
| lane_329 | 3.75 | FORWARD | 2 | road_63 |
| lane_330 | 3.75 | FORWARD | 2 | road_59 |
| lane_331 | 3.75 | FORWARD | 2 | road_56 |
| lane_332 | 3.75 | FORWARD | 2 | road_272 |
| lane_333 | 3.75 | FORWARD | 2 | road_273 |
| lane_334 | 3.75 | FORWARD | 2 | road_274 |
| lane_335 | 3.75 | FORWARD | 2 | road_159 |
| lane_336 | 3.75 | FORWARD | 2 | road_159 |
| lane_337 | 3.75 | FORWARD | 2 | road_275 |
| lane_338 | 3.75 | FORWARD | 2 | road_275 |
| lane_339 | 3.75 | FORWARD | 2 | road_276 |
| lane_340 | 3.75 | FORWARD | 2 | road_277 |
| lane_341 | 3.75 | FORWARD | 2 | road_278 |
| lane_342 | 3.75 | FORWARD | 2 | road_279 |
| lane_343 | 3.75 | FORWARD | 2 | road_280 |
| lane_344 | 3.75 | FORWARD | 2 | road_280 |
| lane_345 | 3.75 | FORWARD | 2 | road_281 |
| lane_346 | 3.75 | FORWARD | 2 | road_282 |
| lane_347 | 3.75 | FORWARD | 2 | road_283 |
| lane_348 | 3.75 | FORWARD | 2 | road_283 |
| lane_349 | 3.75 | FORWARD | 2 | road_284 |
| lane_350 | 3.75 | FORWARD | 2 | road_285 |
| lane_351 | 3.75 | FORWARD | 2 | road_286 |
| lane_352 | 3.75 | FORWARD | 2 | road_286 |
| lane_353 | 3.75 | FORWARD | 2 | road_55 |
| lane_354 | 3.75 | FORWARD | 2 | road_61 |
| lane_355 | 3.75 | FORWARD | 2 | road_287 |
| lane_356 | 3.75 | FORWARD | 2 | road_287 |
| lane_357 | 3.75 | FORWARD | 2 | road_288 |
| lane_358 | 3.75 | FORWARD | 2 | road_289 |
| lane_359 | 3.75 | FORWARD | 4 | road_290 |
| lane_360 | 3.75 | FORWARD | 2 | road_291 |
| lane_361 | 3.75 | FORWARD | 2 | road_292 |
| lane_362 | 3.75 | FORWARD | 2 | road_293 |
| lane_363 | 3.75 | FORWARD | 2 | road_294 |
| lane_364 | 3.75 | FORWARD | 2 | road_295 |
| lane_365 | 3.75 | FORWARD | 2 | road_296 |
| lane_366 | 3.75 | FORWARD | 2 | road_295 |
| lane_367 | 3.75 | FORWARD | 2 | road_295 |
| lane_368 | 3.75 | FORWARD | 2 | road_297 |
| lane_369 | 3.75 | FORWARD | 2 | road_297 |
| lane_370 | 3.75 | FORWARD | 2 | road_298 |
| lane_371 | 3.75 | FORWARD | 2 | road_299 |
| lane_372 | 3.75 | FORWARD | 2 | road_300 |
| lane_373 | 3.75 | FORWARD | 2 | road_301 |
| lane_374 | 3.75 | FORWARD | 2 | road_302 |
| lane_375 | 3.75 | FORWARD | 2 | road_302 |
| lane_376 | 3.75 | FORWARD | 2 | road_302 |
| lane_377 | 3.75 | FORWARD | 2 | road_303 |
| lane_378 | 3.75 | FORWARD | 2 | road_304 |
| lane_379 | 3.75 | FORWARD | 2 | road_305 |
| lane_380 | 3.75 | FORWARD | 2 | road_306 |
| lane_381 | 3.75 | FORWARD | 2 | road_306 |
| lane_382 | 3.75 | FORWARD | 2 | road_306 |
| lane_383 | 3.75 | FORWARD | 5 | road_307 |
| lane_384 | 3.75 | FORWARD | 2 | road_308 |
| lane_385 | 3.75 | FORWARD | 2 | road_309 |
| lane_386 | 3.75 | FORWARD | 7 | road_310 |
| lane_387 | 3.75 | FORWARD | 2 | road_311 |
| lane_388 | 3.75 | FORWARD | 7 | road_312 |
| lane_389 | 3.75 | FORWARD | 6 | road_313 |
| lane_390 | 3.75 | FORWARD | 2 | road_314 |
| lane_391 | 3.75 | FORWARD | 8 | road_315 |
| lane_392 | 3.75 | FORWARD | 3 | road_316 |
| lane_393 | 3.75 | FORWARD | 2 | road_317 |
| lane_394 | 3.75 | FORWARD | 2 | road_318 |
| lane_395 | 3.75 | FORWARD | 2 | road_319 |
| lane_396 | 3.75 | FORWARD | 2 | road_320 |
| lane_397 | 3.75 | FORWARD | 5 | road_321 |
| lane_398 | 3.75 | FORWARD | 6 | road_322 |
| lane_399 | 3.75 | FORWARD | 2 | road_323 |
| lane_400 | 3.75 | FORWARD | 2 | road_324 |
| lane_401 | 3.75 | FORWARD | 3 | road_325 |
| lane_402 | 3.75 | FORWARD | 5 | road_326 |
| lane_403 | 3.75 | FORWARD | 2 | road_327 |
| lane_404（跳过） | 3.75 | FORWARD | 2 | road_328 |
| lane_405（跳过） | 3.75 | FORWARD | 2 | road_329 |
| lane_406（跳过） | 3.75 | FORWARD | 2 | road_330 |
| lane_407（跳过） | 3.75 | FORWARD | 2 | road_331 |
| lane_408 | 3.75 | FORWARD | 3 | road_332 |
| lane_409 | 3.75 | FORWARD | 3 | road_333 |
| lane_410 | 3.75 | FORWARD | 3 | road_334 |
| lane_411 | 3.75 | FORWARD | 3 | road_335 |
| lane_412 | 3.75 | FORWARD | 3 | road_334 |
| lane_413 | 3.75 | FORWARD | 3 | road_333 |
| lane_414 | 3.75 | FORWARD | 3 | road_332 |
| lane_415 | 3.75 | FORWARD | 3 | road_335 |
| lane_416（跳过） | 3.75 | FORWARD | 2 | road_328 |
| lane_417（跳过） | 3.75 | FORWARD | 2 | road_331 |
| lane_418（跳过） | 3.75 | FORWARD | 2 | road_330 |
| lane_419（跳过） | 3.75 | FORWARD | 2 | road_329 |
| lane_420 | 3.75 | FORWARD | 2 | road_336 |
| lane_421 | 3.75 | FORWARD | 2 | road_336 |
| lane_422 | 3.75 | FORWARD | 2 | road_337 |
| lane_423 | 3.75 | FORWARD | 2 | road_337 |
| lane_424 | 3.75 | FORWARD | 2 | road_338 |
| lane_425 | 3.75 | FORWARD | 2 | road_338 |
| lane_426 | 3.75 | FORWARD | 3 | road_339 |
| lane_427 | 3.75 | FORWARD | 5 | road_339 |
| lane_428 | 3.75 | FORWARD | 3 | road_340 |
| lane_429 | 3.75 | FORWARD | 3 | road_340 |
| lane_430 | 3.75 | FORWARD | 5 | road_341 |
| lane_431 | 3.75 | FORWARD | 5 | road_341 |
| lane_432 | 3.75 | FORWARD | 2 | road_342 |
| lane_433 | 3.75 | FORWARD | 2 | road_342 |
| lane_434 | 3.75 | FORWARD | 2 | road_343 |
| lane_435 | 3.75 | FORWARD | 3 | road_344 |
| lane_436 | 3.75 | FORWARD | 3 | road_344 |
| lane_437 | 3.75 | FORWARD | 2 | road_345 |
| lane_438 | 3.75 | FORWARD | 2 | road_345 |
| lane_439 | 3.75 | FORWARD | 2 | road_346 |
| lane_440 | 3.75 | FORWARD | 2 | road_346 |
| lane_441 | 3.75 | FORWARD | 2 | road_347 |
| lane_442 | 3.75 | FORWARD | 2 | road_347 |
| lane_443 | 3.75 | FORWARD | 2 | road_348 |
| lane_444 | 3.75 | FORWARD | 2 | road_348 |
| lane_445 | 3.75 | FORWARD | 2 | road_349 |
| lane_446 | 3.75 | FORWARD | 2 | road_350 |
| lane_447 | 3.75 | FORWARD | 2 | road_351 |
| lane_448 | 3.75 | FORWARD | 2 | road_351 |
| lane_449 | 3.75 | FORWARD | 2 | road_352 |
| lane_450 | 3.75 | FORWARD | 2 | road_353 |
| lane_451 | 3.75 | FORWARD | 6 | road_354 |
| lane_452 | 3.75 | FORWARD | 4 | road_355 |
| lane_453 | 3.75 | FORWARD | 2 | road_356 |
| lane_454 | 3.75 | FORWARD | 2 | road_357 |
| lane_455 | 3.75 | FORWARD | 2 | road_358 |
| lane_456 | 3.75 | FORWARD | 4 | road_359 |
| lane_457 | 3.75 | FORWARD | 2 | road_360 |
| lane_458 | 3.75 | FORWARD | 4 | road_361 |
| lane_459 | 3.75 | FORWARD | 2 | road_362 |
| lane_460 | 3.75 | FORWARD | 2 | road_363 |
| lane_461 | 3.75 | FORWARD | 2 | road_364 |
| lane_462 | 3.75 | FORWARD | 2 | road_364 |
| lane_463 | 3.75 | FORWARD | 9 | road_365 |
| lane_464 | 3.75 | FORWARD | 2 | road_366 |
| lane_465 | 3.75 | FORWARD | 2 | road_366 |
| lane_466 | 3.75 | FORWARD | 8 | road_367 |
| lane_467 | 3.75 | FORWARD | 9 | road_368 |
| lane_468 | 3.75 | FORWARD | 2 | road_369 |
| lane_469 | 3.75 | FORWARD | 2 | road_369 |
| lane_470 | 3.75 | FORWARD | 2 | road_370 |
| lane_471 | 3.75 | FORWARD | 2 | road_371 |
| lane_472 | 3.75 | FORWARD | 6 | road_372 |
| lane_473 | 3.75 | FORWARD | 5 | road_373 |
| lane_474 | 3.75 | FORWARD | 6 | road_374 |
| lane_475 | 3.75 | FORWARD | 2 | road_375 |
| lane_476 | 3.75 | FORWARD | 2 | road_375 |
| lane_477 | 3.75 | FORWARD | 7 | road_376 |
| lane_478 | 3.75 | FORWARD | 7 | road_377 |
| lane_479 | 3.75 | FORWARD | 9 | road_378 |
| lane_480 | 3.75 | FORWARD | 2 | road_379 |
| lane_481 | 3.75 | FORWARD | 2 | road_380 |
| lane_482 | 3.75 | FORWARD | 7 | road_381 |
| lane_483 | 3.75 | FORWARD | 9 | road_382 |
| lane_484 | 3.75 | FORWARD | 9 | road_382 |
| lane_485 | 3.75 | FORWARD | 2 | road_383 |
| lane_486 | 3.75 | FORWARD | 2 | road_384 |
| lane_487 | 3.75 | FORWARD | 2 | road_385 |
| lane_488 | 3.75 | FORWARD | 3 | road_386 |
| lane_489 | 3.75 | FORWARD | 4 | road_387 |
| lane_490 | 3.75 | FORWARD | 7 | road_388 |
| lane_491 | 3.75 | FORWARD | 2 | road_389 |
| lane_492 | 3.75 | FORWARD | 2 | road_389 |
| lane_493 | 3.75 | FORWARD | 9 | road_390 |
| lane_494 | 3.75 | FORWARD | 2 | road_391 |
| lane_495 | 3.75 | FORWARD | 2 | road_391 |
| lane_496 | 3.75 | FORWARD | 2 | road_131 |
| lane_497 | 3.75 | FORWARD | 2 | road_392 |
| lane_498 | 3.75 | FORWARD | 2 | road_393 |
| lane_499 | 3.75 | FORWARD | 2 | road_392 |
| lane_500 | 3.75 | FORWARD | 4 | road_394 |
| lane_501 | 3.75 | FORWARD | 2 | road_133 |
| lane_502 | 3.75 | FORWARD | 2 | road_395 |
| lane_503 | 3.75 | FORWARD | 2 | road_396 |
| lane_504 | 3.75 | FORWARD | 2 | road_396 |
| lane_505 | 3.75 | FORWARD | 2 | road_397 |
| lane_506 | 3.75 | FORWARD | 2 | road_397 |
| lane_507 | 3.75 | FORWARD | 2 | road_398 |
| lane_508 | 3.75 | FORWARD | 2 | road_398 |
| lane_509 | 3.75 | FORWARD | 2 | road_399 |
| lane_510 | 3.75 | FORWARD | 2 | road_400 |
| lane_511 | 3.75 | FORWARD | 2 | road_401 |
| lane_512 | 3.75 | FORWARD | 2 | road_401 |
| lane_513 | 3.75 | FORWARD | 9 | road_402 |
| lane_514 | 3.75 | FORWARD | 9 | road_403 |
| lane_515 | 3.75 | FORWARD | 17 | road_404 |
| lane_516 | 3.75 | FORWARD | 17 | road_404 |
| lane_517 | 3.75 | FORWARD | 2 | road_229 |
| lane_518 | 3.75 | FORWARD | 2 | road_405 |
| lane_519 | 3.75 | FORWARD | 2 | road_405 |
| lane_520 | 3.75 | FORWARD | 17 | road_406 |
| lane_521 | 3.75 | FORWARD | 17 | road_406 |
| lane_522 | 3.75 | FORWARD | 2 | road_407 |
| lane_523 | 3.75 | FORWARD | 2 | road_408 |
| lane_524 | 3.75 | FORWARD | 2 | road_409 |
| lane_525 | 3.75 | FORWARD | 2 | road_409 |
| lane_526 | 3.75 | FORWARD | 2 | road_410 |
| lane_527 | 3.75 | FORWARD | 2 | road_410 |
| lane_528 | 3.75 | FORWARD | 2 | road_411 |
| lane_529 | 3.75 | FORWARD | 2 | road_411 |
| lane_530 | 3.75 | FORWARD | 9 | road_412 |
| lane_531 | 3.75 | FORWARD | 9 | road_413 |
| lane_532 | 3.75 | FORWARD | 2 | road_414 |
| lane_533 | 3.75 | FORWARD | 5 | road_415 |
| lane_534 | 3.75 | FORWARD | 2 | road_416 |
| lane_535 | 3.75 | FORWARD | 5 | road_417 |
| lane_536 | 3.75 | FORWARD | 5 | road_417 |
| lane_537 | 3.75 | FORWARD | 5 | road_418 |
| lane_538 | 3.75 | FORWARD | 2 | road_419 |
| lane_539 | 3.75 | FORWARD | 2 | road_420 |
| lane_540 | 3.75 | FORWARD | 2 | road_421 |
| lane_541 | 3.75 | FORWARD | 2 | road_422 |
| lane_542 | 3.75 | FORWARD | 2 | road_423 |
| lane_543 | 3.75 | FORWARD | 2 | road_424 |
| lane_544 | 3.75 | FORWARD | 2 | road_425 |
| lane_545 | 3.75 | FORWARD | 2 | road_426 |
| lane_546 | 3.75 | FORWARD | 9 | road_427 |
| lane_547 | 3.75 | FORWARD | 9 | road_428 |
| lane_548 | 3.75 | FORWARD | 9 | road_429 |
| lane_549 | 3.75 | FORWARD | 9 | road_430 |
| lane_550 | 3.75 | FORWARD | 2 | road_431 |
| lane_551 | 3.75 | FORWARD | 2 | road_432 |
| lane_552 | 3.75 | FORWARD | 2 | road_433 |
| lane_553 | 3.75 | FORWARD | 2 | road_434 |
| lane_554 | 3.75 | FORWARD | 2 | road_435 |
| lane_555 | 3.75 | FORWARD | 4 | road_436 |
| lane_556 | 3.75 | FORWARD | 4 | road_437 |
| lane_557 | 3.75 | FORWARD | 2 | road_370 |
| lane_558 | 3.75 | FORWARD | 5 | road_438 |
| lane_559 | 3.75 | FORWARD | 6 | road_438 |
| lane_560 | 3.75 | FORWARD | 5 | road_439 |

## 第 3 步：画多边形

- 计数：crosswalk × 34，junction × 9，parkingSpace × 43，area × 1。
- 操作：点击对应元素按钮 → **Draw Polygon** → 依次单击顶点 → **Enter**。junction/crosswalk/pncJunction/clearArea/area 自动闭合；parkingSpace 保持 4 点开放环。
- 87 个多边形逐个顶点坐标见 [完整步骤](/retrace-steps/maps/Xh_2026_contest.md)。

## 第 4 步：画线状实体

- 计数：stopSign × 1，signal × 24，yieldSign × 1，speedBump × 6。
- 操作：点击对应元素按钮 → **Draw Polyline** → 依次单击端点 → **Enter**。
- `stopSign_1`（2 点）：`(116.11361296, 40.08567100) (116.11349460, 40.08567010)`
- `signal_2`（2 点）：`(116.10708880, 40.09291350) (116.10697855, 40.09291266)`
- `signal_3`（2 点）：`(116.10673021, 40.09297572) (116.10672851, 40.09309208)`
- `signal_4`（2 点）：`(116.10685880, 40.09126837) (116.10697643, 40.09126999)`
- `signal_5`（2 点）：`(116.10695305, 40.09116721) (116.10700701, 40.09118763)`
- `signal_6`（2 点）：`(116.09969635, 40.09092463) (116.09981140, 40.09092533)`
- `signal_7`（2 点）：`(116.09958771, 40.09116216) (116.09970102, 40.09116363)`
- `signal_8`（2 点）：`(116.09966862, 40.09107668) (116.09972433, 40.09109336)`
- `signal_9`（2 点）：`(116.10377753, 40.09101604) (116.10377635, 40.09110636)`
- `signal_10`（2 点）：`(116.10383360, 40.09109942) (116.10383293, 40.09117999)`
- `signal_11`（2 点）：`(116.11344580, 40.09135553) (116.11356005, 40.09135685)`
- `signal_12`（2 点）：`(116.11336446, 40.09118822) (116.11336624, 40.09109913)`
- `signal_13`（2 点）：`(116.10695075, 40.09303999) (116.10700927, 40.09305886)`
- `signal_14`（2 点）：`(116.10676800, 40.09113985) (116.10676787, 40.09105284)`
- `signal_15`（2 点）：`(116.10718560, 40.08544697) (116.10718250, 40.08557591)`
- `signal_16`（2 点）：`(116.10690344, 40.08542983) (116.10690688, 40.08529955)`
- `signal_17`（2 点）：`(116.09985613, 40.09113534) (116.09985653, 40.09105154)`
- `signal_18`（2 点）：`(116.11367805, 40.09295875) (116.11356474, 40.09295862)`
- `signal_19`（2 点）：`(116.11333158, 40.09304477) (116.11333128, 40.09314040)`
- `signal_20`（2 点）：`(116.09966791, 40.08554408) (116.09978541, 40.08554722)`
- `signal_21`（2 点）：`(116.09974090, 40.08544178) (116.09980068, 40.08545057)`
- `signal_22`（2 点）：`(116.11356765, 40.09305773) (116.11362836, 40.09306406)`
- `signal_23`（2 点）：`(116.10701072, 40.09096219) (116.10708369, 40.09096231)`
- `signal_24`（2 点）：`(116.09992390, 40.08540390) (116.09992177, 40.08552925)`
- `signal_25`（2 点）：`(116.11359849, 40.09104523) (116.11370075, 40.09104561)`
- `yieldSign_26`（2 点）：`(116.10732970, 40.09315842) (116.10732892, 40.09311104)`
- `speedBump_27`（2 点）：`(116.09974203, 40.08764007) (116.09985947, 40.08763978)`
- `speedBump_28`（2 点）：`(116.09973514, 40.08804970) (116.09984903, 40.08804925)`
- `speedBump_29`（2 点）：`(116.10426328, 40.09308602) (116.10426365, 40.09317799)`
- `speedBump_30`（2 点）：`(116.10366852, 40.09308532) (116.10366737, 40.09317939)`
- `speedBump_31`（2 点）：`(116.10941847, 40.09310575) (116.10941936, 40.09300474)`
- `speedBump_32`（2 点）：`(116.11003032, 40.09310929) (116.11003372, 40.09301602)`

## 第 5 步：创建 Road 并拖入车道

打开 Layers 面板，按顺序点击 **Road** 创建 `road_1…`；多 section 的道路在 Inspector 中点击 **Add section**；把对应 `lane_i` 行拖到 `road_k` 的 section 行上。
- 共 439 条 road，完整 section 分组见 [完整步骤](/retrace-steps/maps/Xh_2026_contest.md)。

## 导出与回读

1. 菜单 `File → Export base_map txt`。
2. 在 **Choose Coordinate System** 中点击 **Custom PROJ**，粘贴 `+proj=utm +zone=50 +ellps=WGS84 +datum=WGS84 +units=m +no_defs`，点击 **Use this projection**。
3. 下载 `apollo-map-*.txt` 后，菜单 `File → Import Apollo Map` 重新导入，核对状态栏计数。

## 自动化测试

```bash
DRAW_RETRACE_MAP=Xh_2026_contest PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \
  pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "Xh_2026_contest:"
```
