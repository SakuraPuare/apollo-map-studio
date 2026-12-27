#!/usr/bin/env node
/**
 * Generate per-map / per-scenario-set step-by-step retrace docs from the
 * 0.25 m downsample recipes.
 *
 * Inputs (first existing wins):
 *   tests/e2e/fixtures/draw-recipes/maps/*.json
 *   .tmp/draw-recipes/maps/*.json
 *   tests/e2e/fixtures/draw-recipes/scenarios/*.json
 *   .tmp/draw-recipes/scenarios/*.json
 *
 * Outputs:
 *   docs/guide/retrace-maps/<map>.md            rendered overview + steps
 *   docs/guide/retrace-maps/index.md
 *   docs/public/retrace-steps/maps/<map>.md     complete per-entity click list
 *   docs/guide/retrace-scenarios/<setId>.md     complete per-scenario steps
 *   docs/guide/retrace-scenarios/index.md
 */
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const fixtureMaps = path.join(root, 'tests/e2e/fixtures/draw-recipes/maps');
const tmpMaps = path.join(root, '.tmp/draw-recipes/maps');
const fixtureScenarios = path.join(root, 'tests/e2e/fixtures/draw-recipes/scenarios');
const tmpScenarios = path.join(root, '.tmp/draw-recipes/scenarios');

function pickDir(a, b, probe) {
  if (fs.existsSync(path.join(a, probe))) return a;
  if (fs.existsSync(path.join(b, probe))) return b;
  throw new Error(`recipes not found in ${a} or ${b}`);
}

const mapsDir = pickDir(fixtureMaps, tmpMaps, 'demo.json');
const scenariosDir = pickDir(fixtureScenarios, tmpScenarios, 'manifest.json');

const outMaps = path.join(root, 'docs/guide/retrace-maps');
const outMapSteps = path.join(root, 'docs/public/retrace-steps/maps');
const outScenarios = path.join(root, 'docs/guide/retrace-scenarios');
const outScenarioSteps = path.join(root, 'docs/public/retrace-steps/scenarios');
for (const dir of [outMaps, outMapSteps, outScenarios, outScenarioSteps]) {
  fs.mkdirSync(dir, { recursive: true });
}

const f4 = (v) => (typeof v === 'number' ? String(Number(v.toFixed(4))) : String(v ?? ''));
const f6 = (v) => (typeof v === 'number' ? String(Number(v.toFixed(6))) : String(v ?? ''));
const f8 = (v) => (typeof v === 'number' ? v.toFixed(8) : String(v ?? ''));
const ll = (p) => (Array.isArray(p?.lonLat) ? `(${f8(p.lonLat[0])}, ${f8(p.lonLat[1])})` : '—');
const llTuple = (p) => `(${f8(p[0])}, ${f8(p[1])})`;
const esc = (s) => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');

function projectionLabel(proj) {
  if (!proj) return '未知';
  if (proj.includes('+proj=utm')) {
    const zone = /\+zone=(\d+)/.exec(proj)?.[1] ?? '?';
    return `UTM ${zone}N`;
  }
  if (proj.includes('+proj=tmerc') && proj.includes('+lat_0=0 +lon_0=0'))
    return 'Local ENU (tmerc 原点 0,0)';
  if (proj.includes('+proj=tmerc')) return 'Transverse Mercator (tmerc)';
  return proj.split(' ').slice(0, 2).join(' ');
}

function laneOptionLine(lane) {
  const width = lane.widthMeters.toFixed(2);
  return `Direction=One-way、Lanes=1、Lane width=${width} m`;
}

function laneCoordsBlock(points) {
  return ['```text', ...points.map((p) => llTuple(p)), '```'].join('\n');
}

function formatTrigger(trigger) {
  if (!trigger) return '无';
  const parts = [`\`${trigger.kind}\``, `rule=\`${trigger.rule}\``, `value=${f4(trigger.value)}`];
  if (trigger.conditionEdge) parts.push(`conditionEdge=\`${trigger.conditionEdge}\``);
  if (trigger.delay !== undefined) parts.push(`delay=${f4(trigger.delay)}`);
  if (trigger.triggeringEntitiesRule)
    parts.push(`triggeringEntitiesRule=\`${trigger.triggeringEntitiesRule}\``);
  if (trigger.triggeringEntityRefs)
    parts.push(`triggeringEntityRefs=[${trigger.triggeringEntityRefs.join(', ')}]`);
  if (trigger.targetRef) parts.push(`targetRef=\`${trigger.targetRef}\``);
  if (trigger.relativeDistanceType)
    parts.push(`relativeDistanceType=\`${trigger.relativeDistanceType}\``);
  if (trigger.position) {
    const p = trigger.position;
    parts.push(`position=(${f4(p.x)}, ${f4(p.y)}${p.h !== undefined ? `, h=${f6(p.h)}` : ''})`);
  }
  return parts.join('，');
}

function formatAction(action) {
  if (!action) return '无';
  const parts = [`\`${action.kind}\``];
  for (const key of [
    'targetRef',
    'targetSpeed',
    'relativeTargetSpeed',
    'relativeTargetLane',
    'dynamicsShape',
    'dynamicsDimension',
    'dynamicsValue',
  ]) {
    if (action[key] !== undefined)
      parts.push(
        `${key}=${typeof action[key] === 'number' ? f4(action[key]) : `\`${action[key]}\``}`,
      );
  }
  return parts.join('，');
}

function formatPoint(p, withSpeed = false) {
  const parts = [`x=${f4(p.x)}`, `y=${f4(p.y)}`];
  if (p.z !== undefined) parts.push(`z=${f4(p.z)}`);
  if (p.h !== undefined) parts.push(`h=${f6(p.h)}`);
  if (p.v !== undefined) parts.push(`v=${f4(p.v)}`);
  if (withSpeed && p.speed !== undefined) parts.push(`speed=${f4(p.speed)}`);
  parts.push(`lonLat=${ll(p)}`);
  return parts.join(' ');
}

function formatMeta(meta) {
  const parts = [];
  for (const [k, v] of Object.entries(meta ?? {})) {
    if (v === undefined || v === null) continue;
    parts.push(`${k}=\`${Array.isArray(v) ? v.join(', ') : String(v)}\``);
  }
  return parts.join('，');
}

function formatRawExtras(rawExtras) {
  const top = rawExtras?.top ?? {};
  const scenario = rawExtras?.scenario ?? {};
  const lines = [];
  const topKeys = Object.keys(top);
  const scenarioKeys = Object.keys(scenario);
  lines.push(
    `- raw 顶层附加字段：${topKeys.length ? topKeys.map((k) => `\`${k}\``).join('、') : '无'}`,
  );
  lines.push(
    `- scenario 内附加字段：${scenarioKeys.length ? scenarioKeys.map((k) => `\`${k}\``).join('、') : '无'}`,
  );
  if (topKeys.length + scenarioKeys.length > 0) {
    const json = JSON.stringify({ top, scenario }, null, 2);
    if (json.length <= 1800) {
      lines.push('```json', json, '```');
    } else {
      lines.push('（字段内容较长，完整 JSON 见配方 `rawExtras`）');
    }
  }
  return lines.join('\n');
}

// ─── maps ─────────────────────────────────────────────────────────────────

const mapFiles = fs
  .readdirSync(mapsDir)
  .filter((f) => f.endsWith('.json') && f !== 'manifest.json')
  .sort((a, b) => a.localeCompare(b));
const mapRecipes = mapFiles.map((f) => JSON.parse(fs.readFileSync(path.join(mapsDir, f), 'utf8')));

function mapFullSteps(recipe) {
  const lines = [];
  lines.push(`# 地图 \`${recipe.name}\` 逐实体重绘步骤（完整版）`, '');
  lines.push(`- 源文件：\`${recipe.sourceFile}\``);
  lines.push(`- 投影：\`${recipe.projection}\`（${projectionLabel(recipe.projection)}）`);
  const drawableLanes = recipe.lanes.filter((lane) => !lane.degenerate).length;
  const degenerateLanes = recipe.lanes.length - drawableLanes;
  lines.push(
    `- 实体：lane ${recipe.lanes.length}${degenerateLanes ? `（可绘制 ${drawableLanes}，退化 ${degenerateLanes}）` : ''} / road ${recipe.roads.length} / polygon ${recipe.polygons.length} / line ${recipe.lines.length}`,
  );
  lines.push(
    `- 抽稀：lane 点 ${recipe.stats.sourceLanePoints} → ${recipe.stats.recipeLanePoints}（容差 ${recipe.toleranceMeters} m）`,
  );
  lines.push(`- 配方：\`tests/e2e/fixtures/draw-recipes/maps/${recipe.name}.json\``);
  lines.push('', '## 通用操作', '');
  lines.push('1. 打开空白工作区（Drawing 模式，Entities: 0）。');
  lines.push('2. 关闭吸附/网格（避免点位被吸附改写）。');
  lines.push(
    `3. 将视野对准 bounds：西南 ${llTuple(recipe.bounds[0])}，东北 ${llTuple(recipe.bounds[1])}；大地图按实体逐个放大（见每条步骤）。`,
  );
  lines.push(
    '4. Lane：`element-lane` → 选宽度/方向/数量 → `draw-tool-lane-drawBezier` → 依次单击锚点 → `Enter`。',
  );
  lines.push(
    '5. Polygon：`element-<type>` → `draw-tool-<type>-drawPolygon` → 依次单击顶点 → `Enter`。',
  );
  lines.push(
    '6. Line：`element-<type>` → `draw-tool-<type>-drawPolyline` → 依次单击端点 → `Enter`。',
  );
  lines.push(
    '7. 导出：`File → Export base_map txt` → Custom PROJ 粘贴上方投影 → Use this projection。',
  );
  lines.push('8. 回读：`File → Import Apollo Map` 导入导出 txt，核对状态栏 lane/road 计数。', '');

  lines.push(`## 车道（${recipe.lanes.length}）`, '');
  recipe.lanes.forEach((lane, index) => {
    lines.push(`### lane_${index + 1}`, '');
    if (lane.degenerate) {
      lines.push('- 退化车道：源长度 < 5 cm（低于 UI 点击/校验分辨率），重绘时跳过。', '');
      return;
    }
    lines.push(
      `- 选项：${laneOptionLine(lane)}；type=${lane.laneType}，direction=${lane.direction}，turn=${lane.turn}${lane.speedLimit !== undefined ? `，speedLimit=${f4(lane.speedLimit)}` : ''}`,
    );
    if (lane.roadIndex !== null) lines.push(`- 所属 road：road_${lane.roadIndex + 1}`);
    lines.push(`- 锚点（${lane.points.length} 个，依次单击后 Enter）：`);
    lines.push(laneCoordsBlock(lane.points), '');
  });

  if (recipe.polygons.length > 0) {
    lines.push(`## 多边形（${recipe.polygons.length}）`, '');
    recipe.polygons.forEach((poly, index) => {
      lines.push(`### ${poly.element}_${index + 1}`, '');
      lines.push(`- 工具：\`element-${poly.element}\` → \`draw-tool-${poly.element}-drawPolygon\``);
      lines.push(`- 顶点（${poly.points.length} 个，依次单击后 Enter）：`);
      lines.push(laneCoordsBlock(poly.points), '');
    });
  }

  if (recipe.lines.length > 0) {
    lines.push(`## 线状实体（${recipe.lines.length}）`, '');
    recipe.lines.forEach((line, index) => {
      lines.push(`### ${line.element}_${index + 1}`, '');
      lines.push(
        `- 工具：\`element-${line.element}\` → \`draw-tool-${line.element}-drawPolyline\``,
      );
      lines.push(`- 端点（${line.points.length} 个，依次单击后 Enter）：`);
      lines.push(laneCoordsBlock(line.points), '');
    });
  }

  if (recipe.roads.length > 0) {
    lines.push(`## Road 分组（${recipe.roads.length}）`, '');
    lines.push(
      '在 LayerTree 中按顺序点击 `+ Road` 创建 `road_1…`，多 section 用 Inspector 的 Add section，然后把对应 lane 行拖进 section：',
      '',
    );
    recipe.roads.forEach((road, index) => {
      const sections = road.sections
        .map(
          (section, si) =>
            `section_${si + 1}: [${section.map((li) => `lane_${li + 1}`).join(', ')}]`,
        )
        .join('；');
      lines.push(
        `- road_${index + 1}${road.junctionId ? `（junctionId=${road.junctionId}）` : ''}：${sections}`,
      );
    });
    lines.push('');
  }
  return lines.join('\n');
}

function mapOverviewPage(recipe) {
  const widths = new Map();
  for (const lane of recipe.lanes)
    widths.set(lane.widthMeters, (widths.get(lane.widthMeters) ?? 0) + 1);
  const widthSummary = [...widths.entries()]
    .sort((a, b) => a[0] - b[0])
    .map(([w, c]) => `${w.toFixed(2)} m × ${c}`)
    .join('，');
  const dirs = new Map();
  for (const lane of recipe.lanes) dirs.set(lane.direction, (dirs.get(lane.direction) ?? 0) + 1);
  const polyCounts = new Map();
  for (const poly of recipe.polygons)
    polyCounts.set(poly.element, (polyCounts.get(poly.element) ?? 0) + 1);
  const lineCounts = new Map();
  for (const line of recipe.lines)
    lineCounts.set(line.element, (lineCounts.get(line.element) ?? 0) + 1);

  const lines = [];
  lines.push('---');
  lines.push(`title: 从空白重绘 ${recipe.name}`);
  lines.push(`description: 把 ${recipe.name} 下采样到 0.25 m 后从空白工作区按步骤重绘并导出回读。`);
  lines.push('---', '');
  lines.push(`# 从空白重绘 \`${recipe.name}\`（0.25 m 下采样）`, '');
  lines.push(`- 源文件：\`${recipe.sourceFile}\``);
  lines.push(`- 投影：\`${recipe.projection}\`（${projectionLabel(recipe.projection)}）`);
  const drawableLanesOverview = recipe.lanes.filter((lane) => !lane.degenerate).length;
  const degenerateOverview = recipe.lanes.length - drawableLanesOverview;
  lines.push(
    `- 实体：lane ${recipe.lanes.length}${degenerateOverview ? `（可绘制 ${drawableLanesOverview}，退化 <5 cm 跳过 ${degenerateOverview}）` : ''} / road ${recipe.roads.length} / polygon ${recipe.polygons.length} / line ${recipe.lines.length}（overlap 由工具自动派生）`,
  );
  lines.push(
    `- 抽稀：lane 点 ${recipe.stats.sourceLanePoints} → ${recipe.stats.recipeLanePoints}（−${(100 - (recipe.stats.recipeLanePoints / Math.max(1, recipe.stats.sourceLanePoints)) * 100).toFixed(1)}%）；多边形点 ${recipe.stats.sourcePolygonPoints} → ${recipe.stats.recipePolygonPoints}；线状点 ${recipe.stats.sourceLinePoints} → ${recipe.stats.recipeLinePoints}`,
  );
  lines.push(`- 配方：\`tests/e2e/fixtures/draw-recipes/maps/${recipe.name}.json\``);
  lines.push(
    `- 完整逐实体步骤下载：[retrace-steps/maps/${recipe.name}.md](/retrace-steps/maps/${recipe.name}.md)`,
  );
  lines.push('', '## 第 1 步：准备空白工作区', '');
  lines.push('1. 打开空白工作区，确认状态栏为 `Drawing` 且 `Entities: 0`。');
  lines.push(
    '2. 在设置中关闭网格吸附（`snapEnabled=false`、`gridEnabled=false`），避免 0.25 m 级锚点被吸附改写。',
  );
  lines.push(
    `3. 把视野对准配方 bounds：西南 ${llTuple(recipe.bounds[0])}，东北 ${llTuple(recipe.bounds[1])}。`,
  );
  lines.push('', '## 第 2 步：画车道', '');
  lines.push(
    `- 共 ${recipe.lanes.length} 条，宽度分布：${widthSummary || '无'}；方向：${[...dirs.entries()].map(([d, c]) => `${d} × ${c}`).join('，')}。`,
  );
  lines.push(
    '- 每条 lane 操作：点击 **Lane** → 设置 Direction/Lanes/Lane width → 点击 **Draw Bezier** → 依次单击锚点 → 按 **Enter** 提交。',
  );
  if (recipe.lanes.length <= 120) {
    lines.push('- 逐条锚点坐标见下方（或完整步骤下载）：', '');
    recipe.lanes.forEach((lane, index) => {
      lines.push(`### lane_${index + 1}（${laneOptionLine(lane)}）`, '');
      lines.push(laneCoordsBlock(lane.points), '');
    });
  } else if (recipe.lanes.length <= 1500) {
    lines.push(
      `- 共 ${recipe.lanes.length} 条，逐条坐标超过页面可读范围；下表列出每条 lane 的选项与锚点数，完整坐标见 [完整步骤](/retrace-steps/maps/${recipe.name}.md)。`,
      '',
    );
    lines.push('| lane | 宽度 (m) | 方向 | 锚点数 | 所属 road |');
    lines.push('| --- | ---: | --- | ---: | --- |');
    recipe.lanes.forEach((lane, index) => {
      lines.push(
        `| lane_${index + 1}${lane.degenerate ? '（跳过）' : ''} | ${lane.widthMeters.toFixed(2)} | ${lane.direction} | ${lane.points.length} | ${lane.roadIndex === null ? '—' : `road_${lane.roadIndex + 1}`} |`,
      );
    });
    lines.push('');
  } else {
    lines.push(
      `- 共 ${recipe.lanes.length} 条（大图）：按配方 \`lanes\` 顺序分批绘制，建议先画完一批再放大/平移；每条 lane 的选项与锚点坐标见 [完整步骤](/retrace-steps/maps/${recipe.name}.md)（逐实体完整清单）与配方 JSON。`,
      '',
    );
    lines.push(
      `- 前 5 条示例：${recipe.lanes
        .slice(0, 5)
        .map(
          (lane, index) =>
            `lane_${index + 1}（${lane.points.length} 点，${lane.widthMeters.toFixed(2)} m）`,
        )
        .join('；')}。`,
    );
    lines.push('');
  }
  if (recipe.polygons.length > 0) {
    lines.push('## 第 3 步：画多边形', '');
    lines.push(`- 计数：${[...polyCounts.entries()].map(([e, c]) => `${e} × ${c}`).join('，')}。`);
    lines.push(
      '- 操作：点击对应元素按钮 → **Draw Polygon** → 依次单击顶点 → **Enter**。junction/crosswalk/pncJunction/clearArea/area 自动闭合；parkingSpace 保持 4 点开放环。',
    );
    if (recipe.polygons.length <= 60) {
      recipe.polygons.forEach((poly, index) => {
        lines.push(
          `- \`${poly.element}_${index + 1}\`（${poly.points.length} 点）：\`${poly.points.map(llTuple).join(' ')}\``,
        );
      });
    } else {
      lines.push(
        `- ${recipe.polygons.length} 个多边形逐个顶点坐标见 [完整步骤](/retrace-steps/maps/${recipe.name}.md)。`,
      );
    }
    lines.push('');
  }
  if (recipe.lines.length > 0) {
    lines.push('## 第 4 步：画线状实体', '');
    lines.push(`- 计数：${[...lineCounts.entries()].map(([e, c]) => `${e} × ${c}`).join('，')}。`);
    lines.push('- 操作：点击对应元素按钮 → **Draw Polyline** → 依次单击端点 → **Enter**。');
    if (recipe.lines.length <= 60) {
      recipe.lines.forEach((line, index) => {
        lines.push(
          `- \`${line.element}_${index + 1}\`（${line.points.length} 点）：\`${line.points.map(llTuple).join(' ')}\``,
        );
      });
    } else {
      lines.push(
        `- ${recipe.lines.length} 条线状实体端点坐标见 [完整步骤](/retrace-steps/maps/${recipe.name}.md)。`,
      );
    }
    lines.push('');
  }
  if (recipe.roads.length > 0) {
    lines.push('## 第 5 步：创建 Road 并拖入车道', '');
    lines.push(
      '打开 Layers 面板，按顺序点击 **Road** 创建 `road_1…`；多 section 的道路在 Inspector 中点击 **Add section**；把对应 `lane_i` 行拖到 `road_k` 的 section 行上。',
    );
    if (recipe.roads.length <= 30) {
      recipe.roads.forEach((road, index) => {
        const sections = road.sections
          .map(
            (section, si) =>
              `section_${si + 1}: [${section.map((li) => `lane_${li + 1}`).join(', ')}]`,
          )
          .join('；');
        lines.push(`- \`road_${index + 1}\`：${sections}`);
      });
    } else {
      lines.push(
        `- 共 ${recipe.roads.length} 条 road，完整 section 分组见 [完整步骤](/retrace-steps/maps/${recipe.name}.md)。`,
      );
    }
    lines.push('');
  }
  lines.push('## 导出与回读', '');
  lines.push('1. 菜单 `File → Export base_map txt`。');
  lines.push(
    `2. 在 **Choose Coordinate System** 中点击 **Custom PROJ**，粘贴 \`${recipe.projection}\`，点击 **Use this projection**。`,
  );
  lines.push(
    '3. 下载 `apollo-map-*.txt` 后，菜单 `File → Import Apollo Map` 重新导入，核对状态栏计数。',
  );
  lines.push('');
  lines.push('## 自动化测试', '');
  lines.push('```bash');
  lines.push(`DRAW_RETRACE_MAP=${recipe.name} PLAYWRIGHT_BASE_URL=http://127.0.0.1:<port> \\`);
  lines.push(
    '  pnpm exec playwright test tests/e2e/draw-map-all-from-blank.spec.ts --project=chromium -g "' +
      recipe.name +
      ':"',
  );
  lines.push('```');
  lines.push('');
  return lines.join('\n');
}

for (const recipe of mapRecipes) {
  fs.writeFileSync(path.join(outMaps, `${recipe.name}.md`), mapOverviewPage(recipe));
  fs.writeFileSync(path.join(outMapSteps, `${recipe.name}.md`), mapFullSteps(recipe));
}

const mapIndex = [];
mapIndex.push('---');
mapIndex.push('title: 全部地图重绘索引');
mapIndex.push(
  'description: assets/map_data 全部 16 张地图的 0.25 m 配方、步骤页与完整逐实体点击清单。',
);
mapIndex.push('---', '');
mapIndex.push('# 全部地图重绘索引（16 张）', '');
mapIndex.push(
  '每张地图都已下采样到 **0.25 m 容差**（RDP），并从空白工作区用真实 UI 工具重绘、导出、回读验证。下表点击进入逐步教程；`完整步骤` 是逐实体坐标下载文件。',
  '',
);
mapIndex.push('| 地图 | lane | road | polygon | line | 投影 | 教程 | 完整步骤 |');
mapIndex.push('| --- | ---: | ---: | ---: | ---: | --- | --- | --- |');
for (const r of mapRecipes) {
  mapIndex.push(
    `| \`${r.name}\` | ${r.lanes.length} | ${r.roads.length} | ${r.polygons.length} | ${r.lines.length} | ${projectionLabel(r.projection)} | [教程](./${encodeURIComponent(r.name)}.md) | [下载](/retrace-steps/maps/${encodeURIComponent(r.name)}.md) |`,
  );
}
mapIndex.push('');
fs.writeFileSync(path.join(outMaps, 'index.md'), mapIndex.join('\n'));

// ─── scenarios ────────────────────────────────────────────────────────────

const manifest = JSON.parse(fs.readFileSync(path.join(scenariosDir, 'manifest.json'), 'utf8'));
const bySet = new Map();
for (const entry of manifest) {
  if (!bySet.has(entry.set)) bySet.set(entry.set, []);
  bySet.get(entry.set).push(entry);
}
const setIds = Array.from(bySet.keys()).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));

function scenarioSteps(recipe) {
  const lines = [];
  lines.push(`## \`${recipe.name}\``, '');
  lines.push(`- 源文件：\`${recipe.source.path}\``);
  lines.push(
    `- 格式：\`${recipe.format}\`；引用地图：\`${recipe.map.declared ?? '—'}\`（解析为 \`${recipe.map.name ?? '—'}\`，投影来源 ${recipe.map.projectionSource}）`,
  );
  lines.push(`- 投影：\`${recipe.projection}\`（${projectionLabel(recipe.projection)}）`);
  lines.push(
    `- 规模：障碍物 ${recipe.obstacles.length} / 红绿灯 ${recipe.trafficLights.length} / 事件 ${recipe.counts.events} / 轨迹顶点 ${recipe.counts.trajectoryVertices} / 主车航点 ${recipe.counts.waypoints}`,
  );
  if (recipe.notes?.length) lines.push(`- 备注：${recipe.notes.join('；')}`);
  lines.push('', '### 步骤 1：新建空白场景', '');
  lines.push(`1. 切到 **Scene** 模式 → \`File → New Scenario\`。`);
  lines.push(
    `2. 格式选择 **${recipe.format === 'classic' ? 'Apollo Classic' : 'OpenSCENARIO'}** → **Create**。`,
  );
  lines.push(
    `3. 投影弹窗选 **Custom PROJ**，粘贴 \`${recipe.projection}\` → **Use this projection**。`,
  );
  lines.push('', '### 步骤 2：视野对准 bounds', '');
  lines.push(`- 西南 ${llTuple(recipe.bounds[0])}，东北 ${llTuple(recipe.bounds[1])}。`);

  lines.push('', '### 步骤 3：放置主车（Ego）', '');
  const ego = recipe.ego;
  if (ego.start) {
    lines.push(
      `1. \`Set Ego Start\` 点击 ${ll(ego.start)}；Inspector：${formatPoint(ego.start)}。`,
    );
  } else lines.push('1. 无 start。');
  if (ego.end) {
    lines.push(`2. \`Set Ego End\` 点击 ${ll(ego.end)}；Inspector：${formatPoint(ego.end)}。`);
  } else lines.push('2. 无 end。');
  if (ego.waypoints.length) {
    lines.push(
      `3. 航点 ${ego.waypoints.length} 个（每个：\`Add Ego Waypoint\` 点击 lonLat，再在 Inspector 填）：`,
    );
    ego.waypoints.forEach((wp, i) => lines.push(`   - waypoint ${i + 1}: ${formatPoint(wp)}`));
  } else lines.push('3. 无航点。');
  if (ego.startVelocity !== undefined || ego.startAcceleration !== undefined) {
    lines.push(
      `4. Movement：Initial speed=${f4(ego.startVelocity ?? 0)}，Initial acceleration=${f4(ego.startAcceleration ?? 0)}。`,
    );
  }
  if (ego.parkingPoint) {
    lines.push(`5. Parking：点击 **Add parking point**，填 ${formatPoint(ego.parkingPoint)}。`);
  }

  lines.push('', '### 步骤 4：放置障碍物', '');
  if (recipe.obstacles.length === 0) lines.push('无。');
  recipe.obstacles.forEach((ob, index) => {
    const tool =
      ob.kind === 'vehicle'
        ? 'Place Vehicle'
        : ob.kind === 'pedestrian'
          ? 'Place Pedestrian'
          : ob.kind === 'bicycle'
            ? 'Place Bicycle'
            : ob.kind === 'miscObject'
              ? 'Place Misc Object'
              : 'Place Static Obstacle';
    lines.push(
      `${index + 1}. **${esc(ob.name)}**（${ob.kind}${ob.category ? `/${ob.category}` : ''}，apolloId=${ob.apolloId}）`,
    );
    lines.push(
      `   - 工具：\`${tool}\` 点击 ${ll(ob.position)}；Inspector：Name=\`${esc(ob.name)}\`，Type=\`${ob.kind}\`${ob.category ? `，Category=\`${ob.category}\`` : ''}，Apollo ID=${ob.apolloId}，${formatPoint(ob.position)}，尺寸 L=${f4(ob.dimensions.length)} / W=${f4(ob.dimensions.width)} / H=${f4(ob.dimensions.height)}，Initial speed=${f4(ob.initialSpeed)}，moving=${ob.moving}，triggerType=\`${ob.triggerType}\`${ob.triggerValue !== undefined ? `，triggerValue=${f4(ob.triggerValue)}` : ''}`,
    );
    if (ob.trajectory.length) {
      lines.push(
        `   - 轨迹（${ob.trajectory.length} 点）：在 TrajectoryEditor 逐点 Add vertex 并填：`,
      );
      ob.trajectory.forEach((pt, ti) =>
        lines.push(`     - 顶点 ${ti + 1}: ${formatPoint(pt, true)}`),
      );
    }
    for (const ev of ob.events) {
      lines.push(
        `   - 事件 \`${esc(ev.name)}\`：触发 ${formatTrigger(ev.trigger)}；动作 ${formatAction(ev.action)}`,
      );
      for (const extra of ev.actions ?? []) lines.push(`     - 附加动作：${formatAction(extra)}`);
    }
  });

  lines.push('', '### 步骤 5：放置红绿灯', '');
  if (recipe.trafficLights.length === 0) lines.push('无。');
  recipe.trafficLights.forEach((light, index) => {
    const sg = light.stateGroup
      .map(
        (s) =>
          `${s.color}${s.keepTime !== undefined ? `(keepTime=${f4(s.keepTime)})` : ''}${s.blink ? '(blink)' : ''}`,
      )
      .join(' → ');
    lines.push(
      `${index + 1}. **Signal ID ${light.signalId}**：\`Place Traffic Light\` 点击 ${ll(light.location)}；Inspector：Signal ID=\`${light.signalId}\`，${formatPoint(light.location)}，Color=\`${light.initialColor}\`${light.initialBlink !== undefined ? `，Initial blink=${light.initialBlink}` : ''}${light.initialKeepTime !== undefined ? `，Initial keep time=${f4(light.initialKeepTime)}` : ''}，Trigger=\`${light.triggerType}\`${light.triggerValue !== undefined ? `，triggerValue=${f4(light.triggerValue)}` : ''}；Timing scheme：${sg || '无'}`,
    );
  });

  lines.push('', '### 步骤 6：补全元信息与未建模字段（Raw 编辑器）', '');
  lines.push(`- meta：${formatMeta(recipe.meta)}`);
  lines.push(formatRawExtras(recipe.rawExtras));
  lines.push(
    '- 操作：Scenarios 面板 → Properties → **Raw** → 把上述 `meta` 与 `rawExtras` 合并进 `doc.raw` → **Apply**。',
  );
  lines.push('', '### 步骤 7：导出与核对', '');
  lines.push(
    `- 菜单 \`File → Export Scenario\`，文件名填 \`${recipe.name}\`；重新解析导出 JSON，对比归一化语义与 \`rawExtras\`。`,
  );
  lines.push('');
  return lines.join('\n');
}

const scenarioIndex = [];
scenarioIndex.push('---');
scenarioIndex.push('title: 全部场景复刻索引');
scenarioIndex.push('description: assets/scenario_sets 20 个场景集 / 380 个场景的逐步复刻步骤。');
scenarioIndex.push('---', '');
scenarioIndex.push('# 全部场景复刻索引（20 个场景集 / 380 个场景）', '');
scenarioIndex.push(
  '每个场景都从 **File → New Scenario** 的空白场景开始，按步骤 1–7 用 ToolStrip + Inspector + Raw 编辑器复刻并导出核对。下表按场景集链接到逐场景步骤。',
  '',
);
scenarioIndex.push('| 场景集 | 场景数 | 格式 | 引用地图 | 步骤页 |');
scenarioIndex.push('| --- | ---: | --- | --- | --- |');
for (const setId of setIds) {
  const entries = bySet.get(setId);
  const formats = [...new Set(entries.map((e) => e.format))].join(', ');
  const maps = [...new Set(entries.map((e) => e.mapName ?? e.mapDir ?? '—'))].join(', ');
  scenarioIndex.push(
    `| \`${setId}\` | ${entries.length} | ${formats} | ${esc(maps)} | [逐场景步骤](./${setId}.md) |`,
  );
}
scenarioIndex.push('');
fs.writeFileSync(path.join(outScenarios, 'index.md'), scenarioIndex.join('\n'));

for (const setId of setIds) {
  const entries = bySet.get(setId);
  const lines = [];
  const fullLines = [];
  lines.push('---');
  lines.push(`title: 场景集 ${setId} 复刻步骤`);
  lines.push(
    `description: ${entries.length} 个场景的复刻概览与完整逐实体步骤下载（File → New Scenario 起，逐实体填写 Inspector、事件与 Raw 字段）。`,
  );
  lines.push('---', '');
  lines.push(`# 场景集 \`${setId}\` 复刻步骤（${entries.length} 个场景）`, '');
  lines.push(
    '通用约定：每个场景都从空白工作区开始，使用真实 UI（ToolStrip 工具点击画布 + Inspector 精确回填 + Raw 编辑器补元信息），导出后用解析器对比归一化语义。详细说明见 [从空白复刻场景](/guide/reproduce-scenarios-from-blank)。',
    '',
  );
  lines.push(
    `> 本页列出每个场景的格式、投影、规模与 Ego/障碍物/红绿灯清单；每个场景完整的第 1–7 步精确坐标、Inspector 字段、轨迹、事件与 Raw JSON 见下载：[场景集 ${setId} 完整逐实体步骤](/retrace-steps/scenarios/${setId}.md)。`,
    '',
  );
  fullLines.push(`# 场景集 \`${setId}\` 完整逐实体复刻步骤（${entries.length} 个场景）`, '');
  fullLines.push(
    '通用约定：每个场景都从空白工作区开始（Scene 模式 → File → New Scenario），按步骤 1–7 用 ToolStrip + Inspector + Raw 编辑器复刻并导出核对。',
    '',
  );
  for (const entry of entries) {
    const recipe = JSON.parse(
      fs.readFileSync(path.join(scenariosDir, `${entry.name}.json`), 'utf8'),
    );
    fullLines.push(scenarioSteps(recipe));
    lines.push(`## \`${recipe.name}\``, '');
    lines.push(
      `- 源文件：\`${recipe.source.path}\`；格式 \`${recipe.format}\`；地图 \`${recipe.map.declared ?? '—'}\`（\`${recipe.map.name ?? '—'}\`）；投影 ${projectionLabel(recipe.projection)}`,
    );
    lines.push(
      `- 规模：障碍物 ${recipe.obstacles.length} / 红绿灯 ${recipe.trafficLights.length} / 事件 ${recipe.counts.events} / 轨迹顶点 ${recipe.counts.trajectoryVertices} / 航点 ${recipe.counts.waypoints}`,
    );
    if (recipe.ego.start || recipe.ego.end) {
      lines.push(
        `- Ego：start ${recipe.ego.start ? ll(recipe.ego.start) : '—'}，end ${recipe.ego.end ? ll(recipe.ego.end) : '—'}`,
      );
    }
    if (recipe.obstacles.length) {
      lines.push(
        `- 障碍物：${recipe.obstacles.map((o) => `${esc(o.name)}(${o.kind}${o.category ? `/${o.category}` : ''})`).join('、')}`,
      );
    }
    if (recipe.trafficLights.length) {
      lines.push(
        `- 红绿灯：${recipe.trafficLights.map((l) => `${l.signalId}@${ll(l.location)}`).join('、')}`,
      );
    }
    lines.push(
      `- 完整步骤：[下载](/retrace-steps/scenarios/${setId}.md)（含每个实体的精确坐标与字段）`,
      '',
    );
  }
  fs.writeFileSync(path.join(outScenarios, `${setId}.md`), lines.join('\n'));
  fs.writeFileSync(path.join(outScenarioSteps, `${setId}.md`), fullLines.join('\n'));
}

console.log(
  `[retrace-docs] maps=${mapRecipes.length} scenarioSets=${setIds.length} scenarios=${manifest.length} -> docs/guide/retrace-maps, docs/guide/retrace-scenarios, docs/public/retrace-steps/{maps,scenarios}`,
);
