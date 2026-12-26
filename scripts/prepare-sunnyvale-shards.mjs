#!/usr/bin/env node
/**
 * Split an exact-retrace target into contiguous drawing shards for parallel
 * real-UI authoring.
 *
 * Inputs (produced by scripts/exact-map-cli.mjs build-recipes):
 *   .tmp/retrace-targets/<map>/draw.json
 *   .tmp/retrace-targets/<map>/attributes.json
 *
 * Outputs:
 *   .tmp/retrace-shards/<map>/manifest.json
 *   .tmp/retrace-shards/<map>/shard-<i>/{draw.json,attributes.json,shard.json}
 *
 * Each shard keeps a contiguous slice of lanes/polygons/lines in original
 * order, plus the matching slice of lane/signal/other attribute rows so the
 * positional bulk-attributes apply inside a shard lines up 1:1 with what the
 * shard drew. Roads/overlaps are intentionally omitted from shards; they are
 * applied once after merging all shard exports. The full target files are
 * never modified.
 *
 * Usage:
 *   node scripts/prepare-sunnyvale-shards.mjs [--map sunnyvale] [--shards 8]
 *     [--target-dir .tmp/retrace-targets] [--out .tmp/retrace-shards]
 */
import fs from 'node:fs';
import path from 'node:path';
import process from 'node:process';

const DEFAULTS = {
  map: 'sunnyvale',
  shards: 8,
  targetDir: '.tmp/retrace-targets',
  out: '.tmp/retrace-shards',
};

function parseArgs(argv) {
  const options = { ...DEFAULTS };
  const takeValue = (index, flag) => {
    const value = argv[index + 1];
    if (value === undefined || value.startsWith('--')) {
      throw new Error(`${flag} requires a value`);
    }
    return value;
  };
  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    if (arg === '--help' || arg === '-h') {
      console.log(
        'Usage: node scripts/prepare-sunnyvale-shards.mjs [--map sunnyvale] [--shards 8] [--target-dir .tmp/retrace-targets] [--out .tmp/retrace-shards]',
      );
      process.exit(0);
    } else if (arg === '--map') {
      options.map = takeValue(index, arg);
      index += 1;
    } else if (arg.startsWith('--map=')) {
      options.map = arg.slice('--map='.length);
    } else if (arg === '--shards') {
      options.shards = Number(takeValue(index, arg));
      index += 1;
    } else if (arg.startsWith('--shards=')) {
      options.shards = Number(arg.slice('--shards='.length));
    } else if (arg === '--target-dir') {
      options.targetDir = takeValue(index, arg);
      index += 1;
    } else if (arg.startsWith('--target-dir=')) {
      options.targetDir = arg.slice('--target-dir='.length);
    } else if (arg === '--out') {
      options.out = takeValue(index, arg);
      index += 1;
    } else if (arg.startsWith('--out=')) {
      options.out = arg.slice('--out='.length);
    } else {
      throw new Error(`Unknown argument: ${arg}`);
    }
  }
  if (!Number.isInteger(options.shards) || options.shards < 1 || options.shards > 64) {
    throw new Error(`--shards must be an integer in 1..64, got ${options.shards}`);
  }
  return options;
}

function readJson(filePath) {
  return JSON.parse(fs.readFileSync(filePath, 'utf8'));
}

function splitRange(total, index, count) {
  return [Math.floor((index * total) / count), Math.floor(((index + 1) * total) / count)];
}

/** Per-element ordinal range covered by items[start..end) in the source list. */
function elementOrdinalRanges(items, start, end) {
  const totals = new Map();
  const starts = new Map();
  const counts = new Map();
  items.forEach((item, idx) => {
    const element = item.element;
    const ordinal = totals.get(element) ?? 0;
    totals.set(element, ordinal + 1);
    if (idx >= start && idx < end) {
      if (!starts.has(element)) starts.set(element, ordinal);
      counts.set(element, (counts.get(element) ?? 0) + 1);
    }
  });
  return { totals, starts, counts };
}

function countByElement(items) {
  const counts = new Map();
  for (const item of items) counts.set(item.element, (counts.get(item.element) ?? 0) + 1);
  return counts;
}

function computeBounds(lanes, polygons, lines) {
  let minLon = Infinity;
  let minLat = Infinity;
  let maxLon = -Infinity;
  let maxLat = -Infinity;
  const visit = (points) => {
    for (const point of points) {
      const [lon, lat] = point;
      if (lon < minLon) minLon = lon;
      if (lon > maxLon) maxLon = lon;
      if (lat < minLat) minLat = lat;
      if (lat > maxLat) maxLat = lat;
    }
  };
  for (const lane of lanes) visit(lane.points);
  for (const polygon of polygons) visit(polygon.points);
  for (const line of lines) visit(line.points);
  if (!Number.isFinite(minLon) || !Number.isFinite(minLat)) {
    return [
      [0, 0],
      [0.0001, 0.0001],
    ];
  }
  const padLon = Math.max((maxLon - minLon) * 0.15, 0.00002);
  const padLat = Math.max((maxLat - minLat) * 0.15, 0.00002);
  return [
    [minLon - padLon, minLat - padLat],
    [maxLon + padLon, maxLat + padLat],
  ];
}

function buildShardCounts(lanes, polygons, lines) {
  const counts = {};
  const add = (key) => {
    counts[key] = (counts[key] ?? 0) + 1;
  };
  for (let index = 0; index < lanes.length; index += 1) add('lane');
  for (const polygon of polygons) add(polygon.element);
  for (const line of lines) add(line.element);
  return counts;
}

function main() {
  const options = parseArgs(process.argv.slice(2));
  const repoRoot = process.cwd();
  const targetDir = path.resolve(repoRoot, options.targetDir, options.map);
  const drawPath = path.join(targetDir, 'draw.json');
  const attributesPath = path.join(targetDir, 'attributes.json');
  for (const required of [drawPath, attributesPath]) {
    if (!fs.existsSync(required)) {
      throw new Error(`Missing target file: ${required}. Run exact-map-cli build-recipes first.`);
    }
  }
  const draw = readJson(drawPath);
  const attributes = readJson(attributesPath);
  const sourceLanes = Array.isArray(draw.lanes) ? draw.lanes : [];
  const sourcePolygons = Array.isArray(draw.polygons) ? draw.polygons : [];
  const sourceLines = Array.isArray(draw.lines) ? draw.lines : [];
  const attrLanes = Array.isArray(attributes.lanes) ? attributes.lanes : [];
  const attrSignals = Array.isArray(attributes.signals) ? attributes.signals : [];
  const attrOther = Array.isArray(attributes.other) ? attributes.other : [];
  const attrRoads = Array.isArray(attributes.roads) ? attributes.roads : [];
  const attrOverlaps = Array.isArray(attributes.overlaps) ? attributes.overlaps : [];

  if (attrLanes.length !== sourceLanes.length) {
    throw new Error(
      `attributes.lanes (${attrLanes.length}) != draw.lanes (${sourceLanes.length}); shard slicing would misalign.`,
    );
  }
  const signalLineCount = sourceLines.filter((line) => line.element === 'signal').length;
  if (attrSignals.length !== signalLineCount) {
    throw new Error(
      `attributes.signals (${attrSignals.length}) != drawn signal lines (${signalLineCount}); shard slicing would misalign.`,
    );
  }
  const drawCountsByType = countByElement(sourcePolygons);
  for (const [element, count] of countByElement(sourceLines)) {
    drawCountsByType.set(element, (drawCountsByType.get(element) ?? 0) + count);
  }
  const otherCountsByType = new Map();
  for (const row of attrOther) {
    otherCountsByType.set(row.entityType, (otherCountsByType.get(row.entityType) ?? 0) + 1);
  }
  for (const [entityType, attrCount] of otherCountsByType) {
    const drawnCount = drawCountsByType.get(entityType) ?? 0;
    if (attrCount !== drawnCount && !(entityType === 'rsu' && drawnCount === 0)) {
      throw new Error(
        `attributes.other ${entityType} rows (${attrCount}) != drawn geometry (${drawnCount}); shard slicing would misalign.`,
      );
    }
  }

  const outRoot = path.resolve(repoRoot, options.out, options.map);
  fs.rmSync(outRoot, { recursive: true, force: true });
  fs.mkdirSync(outRoot, { recursive: true });

  const shardEntries = [];
  const totals = {
    lanes: sourceLanes.length,
    polygons: sourcePolygons.length,
    lines: sourceLines.length,
    signals: attrSignals.length,
    other: attrOther.length,
    roads: attrRoads.length,
    overlaps: attrOverlaps.length,
    drawnEntities: sourceLanes.length + sourcePolygons.length + sourceLines.length,
    finalEntities:
      attrLanes.length +
      attrSignals.length +
      attrOther.length +
      attrRoads.length +
      attrOverlaps.length,
  };

  for (let index = 0; index < options.shards; index += 1) {
    const [laneStart, laneEnd] = splitRange(sourceLanes.length, index, options.shards);
    const [polygonStart, polygonEnd] = splitRange(sourcePolygons.length, index, options.shards);
    const [lineStart, lineEnd] = splitRange(sourceLines.length, index, options.shards);

    const lanes = sourceLanes.slice(laneStart, laneEnd);
    const polygons = sourcePolygons.slice(polygonStart, polygonEnd);
    const lines = sourceLines.slice(lineStart, lineEnd);
    const shardLaneAttributes = attrLanes.slice(laneStart, laneEnd);

    const polygonRanges = elementOrdinalRanges(sourcePolygons, polygonStart, polygonEnd);
    const lineRanges = elementOrdinalRanges(sourceLines, lineStart, lineEnd);
    const signalOrdinalStart = sourceLines
      .slice(0, lineStart)
      .filter((line) => line.element === 'signal').length;
    const signalCount = lines.filter((line) => line.element === 'signal').length;
    const signals = attrSignals.slice(signalOrdinalStart, signalOrdinalStart + signalCount);

    const otherCursor = new Map();
    const shardOther = [];
    for (const row of attrOther) {
      const entityType = row.entityType;
      const ordinal = otherCursor.get(entityType) ?? 0;
      otherCursor.set(entityType, ordinal + 1);
      let start = 0;
      let count = 0;
      if (polygonRanges.counts.has(entityType)) {
        start = polygonRanges.starts.get(entityType) ?? 0;
        count = polygonRanges.counts.get(entityType) ?? 0;
      } else if (lineRanges.counts.has(entityType)) {
        start = lineRanges.starts.get(entityType) ?? 0;
        count = lineRanges.counts.get(entityType) ?? 0;
      } else if (entityType === 'rsu' && (drawCountsByType.get(entityType) ?? 0) === 0) {
        start = 0;
        count = index === 0 ? (otherCountsByType.get(entityType) ?? 0) : 0;
      }
      if (ordinal >= start && ordinal < start + count) shardOther.push(row);
    }

    const shardDraw = {
      schemaVersion: 1,
      name: `${options.map}-shard-${index}`,
      sourceFile: typeof draw.sourceFile === 'string' ? draw.sourceFile : options.map,
      format: 'txt',
      projection: typeof draw.projection === 'string' ? draw.projection : '',
      toleranceMeters: typeof draw.toleranceMeters === 'number' ? draw.toleranceMeters : 0,
      bounds: computeBounds(lanes, polygons, lines),
      counts: buildShardCounts(lanes, polygons, lines),
      lanes,
      roads: [],
      polygons,
      lines,
      stats: {},
    };
    const shardAttributes = {
      header: {},
      lanes: shardLaneAttributes,
      roads: [],
      overlaps: [],
      signals,
      other: shardOther,
    };
    const shardDir = path.join(outRoot, `shard-${index}`);
    fs.mkdirSync(shardDir, { recursive: true });
    fs.writeFileSync(path.join(shardDir, 'draw.json'), JSON.stringify(shardDraw));
    fs.writeFileSync(path.join(shardDir, 'attributes.json'), JSON.stringify(shardAttributes));

    const otherByType = {};
    for (const row of shardOther) {
      otherByType[row.entityType] = (otherByType[row.entityType] ?? 0) + 1;
    }
    const entry = {
      index,
      name: `shard-${index}`,
      dir: path.relative(repoRoot, shardDir).split(path.sep).join('/'),
      ranges: {
        lanes: [laneStart, laneEnd],
        polygons: [polygonStart, polygonEnd],
        lines: [lineStart, lineEnd],
        signals: [signalOrdinalStart, signalOrdinalStart + signalCount],
      },
      counts: {
        lanes: lanes.length,
        polygons: polygons.length,
        lines: lines.length,
        signals: signals.length,
        other: shardOther.length,
        otherByType,
        drawnEntities: lanes.length + polygons.length + lines.length,
      },
    };
    fs.writeFileSync(path.join(shardDir, 'shard.json'), `${JSON.stringify(entry, null, 2)}\n`);
    shardEntries.push(entry);
  }

  const manifest = {
    map: options.map,
    shardCount: options.shards,
    generatedAt: new Date().toISOString(),
    targetDir: path.relative(repoRoot, targetDir).split(path.sep).join('/'),
    source: {
      draw: path.relative(repoRoot, drawPath).split(path.sep).join('/'),
      attributes: path.relative(repoRoot, attributesPath).split(path.sep).join('/'),
    },
    totals,
    shards: shardEntries,
  };
  fs.writeFileSync(path.join(outRoot, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  for (const shard of shardEntries) {
    console.log(
      `[shards] ${options.map} shard-${shard.index}: lanes=${shard.counts.lanes} ` +
        `polygons=${shard.counts.polygons} lines=${shard.counts.lines} ` +
        `signals=${shard.counts.signals} other=${shard.counts.other} ` +
        `drawn=${shard.counts.drawnEntities}`,
    );
  }
  console.log(
    `[shards] ${options.map}: ${options.shards} shard(s) under ${path.relative(repoRoot, outRoot)} ` +
      `(drawn=${totals.drawnEntities}, finalEntities=${totals.finalEntities}, ` +
      `roads=${totals.roads}, overlaps=${totals.overlaps})`,
  );
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : String(error));
  process.exitCode = 1;
}
