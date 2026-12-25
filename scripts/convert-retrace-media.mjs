#!/usr/bin/env node
/**
 * Convert raw retrace operation recordings (WebM) into compact animated WebP
 * time-lapse clips for the docs gallery.
 *
 * Input layout (default):
 *   .tmp/retrace-videos-raw/<op>/<op>.webm       raw screen recording (stays local; .tmp is gitignored)
 *   .tmp/retrace-videos-raw/<op>/<op>.json       optional per-operation metadata
 *   .tmp/retrace-videos-raw/manifest.json        optional aggregate manifest
 *
 * Output (default):
 *   docs/public/retrace-media/<op>.webp          animated WebP thumbnail/time-lapse
 *   docs/public/retrace-media/<op>.json          sidecar (dimensions, bytes, fps, durations, raw path, source metadata)
 *
 * Conversion:
 *   - Clips <= --max-seconds keep the original duration at up to --fps-max fps.
 *   - Longer clips become a time-lapse of about --max-seconds at <= 8 fps (at most
 *     maxSeconds * 8 sampled frames), regardless of how long the raw recording is.
 *   - Primary encoder: ffmpeg `-c:v libwebp_anim`. If the ffmpeg build has no WebP
 *     encoder, the script falls back to extracting frames with ffmpeg and encoding
 *     them with `img2webp` (webp tools).
 *
 * Usage (from the repo root):
 *   node scripts/convert-retrace-media.mjs
 *   node scripts/convert-retrace-media.mjs --only map-demo,scenario-66c44a85f35ff86b467afeb7__66b0414b0e2266274500a221
 *   node scripts/convert-retrace-media.mjs --force --jobs 4
 *
 * Options:
 *   --videos-dir <dir>   raw recordings root (default .tmp/retrace-videos-raw)
 *   --out <dir>          WebP output dir (default docs/public/retrace-media)
 *   --only <a,b>         only convert matching operations (repeatable; comma/space separated)
 *   --force              reconvert even if the WebP is newer than the raw WebM
 *   --jobs <n>           parallel ffmpeg/img2webp processes (default 8)
 *   --ffmpeg <path>      ffmpeg binary (default env FFMPEG_PATH or `ffmpeg`)
 *   --ffprobe <path>     ffprobe binary (default sibling of --ffmpeg or `ffprobe`)
 *   --max-seconds <n>    time-lapse target duration (default 12)
 *   --width <px>         max output width, height keeps aspect (default 480)
 *   --fps-max <n>        max sampling/playback fps (default 10)
 *   --quality <0-100>    WebP quality (default 45)
 *   --allow-failures     exit 0 even if some videos fail (default exits 1)
 *   --help
 *
 * The run is resumable: existing up-to-date `<out>/<op>.webp` + `.json` pairs are
 * skipped unless --force is given or the raw WebM is newer.
 */
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import process from 'node:process';

const REPO_ROOT = path.resolve(import.meta.dirname, '..');

const DEFAULT_OPTIONS = {
  videosDir: '.tmp/retrace-videos-raw',
  out: 'docs/public/retrace-media',
  only: [],
  force: false,
  jobs: 8,
  ffmpeg: process.env.FFMPEG_PATH || 'ffmpeg',
  ffprobe: process.env.FFPROBE_PATH || null,
  maxSeconds: 12,
  width: 480,
  fpsMax: 10,
  quality: 45,
  allowFailures: false,
};

// Time-lapse clips aim for ~maxSeconds at 8 fps (<= maxSeconds * 8 frames).
const TIMELAPSE_PLAY_FPS = 8;

function usage() {
  return [
    'Usage: node scripts/convert-retrace-media.mjs [options]',
    '',
    '  --videos-dir <dir>   raw recordings root (default .tmp/retrace-videos-raw)',
    '  --out <dir>          WebP output dir (default docs/public/retrace-media)',
    '  --only <a,b>         only convert matching operations (repeatable)',
    '  --force              reconvert even when output is newer than source',
    '  --jobs <n>           parallel conversion processes (default 8)',
    '  --ffmpeg <path>      ffmpeg binary (default `ffmpeg`)',
    '  --ffprobe <path>     ffprobe binary (default sibling of --ffmpeg or `ffprobe`)',
    '  --max-seconds <n>    time-lapse target duration in seconds (default 12)',
    '  --width <px>         max output width in pixels (default 480)',
    '  --fps-max <n>        max sampling/playback fps (default 10)',
    '  --quality <0-100>    WebP quality (default 45)',
    '  --allow-failures     exit 0 even if some videos fail',
    '  --help',
  ].join('\n');
}

function parseNumberInRange(raw, flag, { integer = false, min = 0, max = Infinity } = {}) {
  const value = Number(raw);
  if (
    !Number.isFinite(value) ||
    value < min ||
    value > max ||
    (integer && !Number.isInteger(value))
  ) {
    throw new Error(
      `${flag} expects a${integer ? 'n integer' : ' number'} in [${min}, ${max}], got: ${raw}`,
    );
  }
  return value;
}

function parseArgv(argv) {
  const options = { ...DEFAULT_OPTIONS, help: false };

  const takeValue = (index, flag) => {
    const next = argv[index + 1];
    if (next === undefined || next.startsWith('--')) throw new Error(`${flag} requires a value`);
    return next;
  };
  const addOnly = (value) => {
    options.only.push(
      ...value
        .split(/[,\s]+/)
        .map((item) => item.trim())
        .filter(Boolean),
    );
  };

  for (let index = 0; index < argv.length; index += 1) {
    const arg = argv[index];
    const [flag, inlineValue] =
      arg.startsWith('--') && arg.includes('=')
        ? [arg.slice(0, arg.indexOf('=')), arg.slice(arg.indexOf('=') + 1)]
        : [arg, undefined];
    const value = () => {
      if (inlineValue !== undefined) return inlineValue;
      const next = takeValue(index, flag);
      index += 1;
      return next;
    };

    if (flag === '--help' || flag === '-h') options.help = true;
    else if (flag === '--videos-dir') options.videosDir = value();
    else if (flag === '--out') options.out = value();
    else if (flag === '--only') addOnly(value());
    else if (flag === '--force') options.force = true;
    else if (flag === '--allow-failures') options.allowFailures = true;
    else if (flag === '--jobs')
      options.jobs = parseNumberInRange(value(), flag, { integer: true, min: 1, max: 64 });
    else if (flag === '--ffmpeg') options.ffmpeg = value();
    else if (flag === '--ffprobe') options.ffprobe = value();
    else if (flag === '--max-seconds')
      options.maxSeconds = parseNumberInRange(value(), flag, { min: 0.1, max: 600 });
    else if (flag === '--width')
      options.width = parseNumberInRange(value(), flag, { integer: true, min: 16, max: 4096 });
    else if (flag === '--fps-max')
      options.fpsMax = parseNumberInRange(value(), flag, { min: 0.1, max: 60 });
    else if (flag === '--quality')
      options.quality = parseNumberInRange(value(), flag, { min: 0, max: 100 });
    else throw new Error(`Unknown option: ${arg}`);
  }

  return options;
}

function resolveFromRoot(value) {
  return path.isAbsolute(value) ? value : path.resolve(REPO_ROOT, value);
}

function toRepoRelative(filePath) {
  const rel = path.relative(REPO_ROOT, filePath);
  if (rel && !rel.startsWith('..') && !path.isAbsolute(rel)) return rel.split(path.sep).join('/');
  return filePath;
}

function readJson(filePath) {
  try {
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  } catch (error) {
    console.warn(`[retrace-media] warning: failed to parse ${filePath}: ${String(error)}`);
    return null;
  }
}

function durationMsFromMeta(meta) {
  const candidates = [
    meta?.durationMs,
    meta?.video?.durationMs,
    meta?.recording?.durationMs,
    meta?.rawDurationMs,
  ];
  for (const candidate of candidates) {
    if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate > 0)
      return candidate;
  }
  const secondsCandidates = [meta?.durationSeconds, meta?.video?.durationSeconds];
  for (const candidate of secondsCandidates) {
    if (typeof candidate === 'number' && Number.isFinite(candidate) && candidate > 0) {
      return candidate * 1000;
    }
  }
  return null;
}

function inferKind(name) {
  if (name.startsWith('map-')) return 'map';
  if (name.startsWith('scenario-')) return 'scenario';
  if (name.startsWith('clip-')) return 'clip';
  return 'other';
}

function inferMap(name) {
  return name.startsWith('map-') ? name.slice(4) : null;
}

function inferScenario(name) {
  return name.startsWith('scenario-') ? name.slice(9) : null;
}

function scanRawVideos(videosDir) {
  if (!fs.existsSync(videosDir)) return [];
  const manifestPath = path.join(videosDir, 'manifest.json');
  const manifest = fs.existsSync(manifestPath) ? readJson(manifestPath) : null;
  const manifestEntries = Array.isArray(manifest)
    ? manifest
    : Array.isArray(manifest?.operations)
      ? manifest.operations
      : Array.isArray(manifest?.videos)
        ? manifest.videos
        : [];
  const manifestByName = new Map();
  for (const entry of manifestEntries) {
    if (!entry || typeof entry !== 'object') continue;
    const derived =
      entry.name ??
      (typeof entry.video?.file === 'string'
        ? path.basename(entry.video.file, path.extname(entry.video.file))
        : null);
    if (derived) manifestByName.set(String(derived), entry);
  }

  const found = new Map();
  const addVideo = (name, dirName, webmPath, meta) => {
    if (found.has(name)) return;
    const merged = {
      ...(manifestByName.get(name) ?? manifestByName.get(dirName) ?? {}),
      ...(meta ?? {}),
    };
    found.set(name, { name, dirName, webmPath, meta: merged });
  };

  for (const dirent of fs
    .readdirSync(videosDir, { withFileTypes: true })
    .sort((a, b) => a.name.localeCompare(b.name))) {
    if (dirent.isDirectory()) {
      const dirName = dirent.name;
      const dir = path.join(videosDir, dirName);
      let webmPath = path.join(dir, `${dirName}.webm`);
      if (!fs.existsSync(webmPath)) {
        const fallback = fs
          .readdirSync(dir)
          .filter((file) => file.toLowerCase().endsWith('.webm'))
          .sort()[0];
        if (fallback) webmPath = path.join(dir, fallback);
      }
      if (!fs.existsSync(webmPath)) continue;

      const metaCandidates = [
        path.join(dir, `${dirName}.json`),
        ...fs
          .readdirSync(dir)
          .filter((file) => file.toLowerCase().endsWith('.json'))
          .sort()
          .map((file) => path.join(dir, file)),
      ];
      let meta = null;
      for (const candidate of new Set(metaCandidates)) {
        if (!fs.existsSync(candidate)) continue;
        meta = readJson(candidate);
        if (meta) break;
      }
      const opName = typeof meta?.name === 'string' && meta.name ? meta.name : dirName;
      addVideo(opName, dirName, webmPath, meta);
    } else if (dirent.isFile() && dirent.name.toLowerCase().endsWith('.webm')) {
      const opName = path.basename(dirent.name, path.extname(dirent.name));
      const webmPath = path.join(videosDir, dirent.name);
      const meta = readJson(path.join(videosDir, `${opName}.json`));
      addVideo(opName, opName, webmPath, meta);
    }
  }

  return [...found.values()].sort((a, b) => a.name.localeCompare(b.name));
}

function aliasesFor(item) {
  const aliases = new Set([item.name, item.dirName]);
  const kind = item.meta?.kind ?? inferKind(item.name);
  if (kind === 'map') {
    const map = item.meta?.map ?? inferMap(item.name);
    if (map) {
      aliases.add(String(map));
      aliases.add(`map-${map}`);
    }
  } else if (kind === 'scenario') {
    const scenario = item.meta?.scenario ?? inferScenario(item.name);
    if (scenario) {
      aliases.add(String(scenario));
      aliases.add(`scenario-${scenario}`);
      const parts = String(scenario).split('__');
      for (const part of parts) if (part) aliases.add(part);
    }
  }
  return [...aliases];
}

function filterByOnly(items, only) {
  if (only.length === 0) return items;
  const wanted = new Set(only.map((token) => token.toLowerCase()));
  return items.filter((item) =>
    aliasesFor(item).some((alias) => wanted.has(String(alias).toLowerCase())),
  );
}

function run(command, args) {
  return new Promise((resolve) => {
    let stdout = '';
    let stderr = '';
    let child;
    try {
      child = spawn(command, args, { stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (error) {
      resolve({ code: -1, stdout, stderr: String(error) });
      return;
    }
    child.stdout?.on('data', (chunk) => {
      stdout += chunk;
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk;
    });
    child.on('error', (error) => {
      resolve({ code: -1, stdout, stderr: `${stderr}${error.message}` });
    });
    child.on('close', (code) => resolve({ code: code ?? -1, stdout, stderr }));
  });
}

function parseRate(raw) {
  if (typeof raw === 'number') return Number.isFinite(raw) && raw > 0 ? raw : 0;
  if (typeof raw !== 'string' || !raw.trim()) return 0;
  if (raw.includes('/')) {
    const [num, den] = raw.split('/').map(Number);
    if (Number.isFinite(num) && Number.isFinite(den) && den > 0) return num / den;
    return 0;
  }
  const value = Number(raw);
  return Number.isFinite(value) && value > 0 ? value : 0;
}

function resolveFfprobe(ffmpegPath, explicit) {
  if (explicit) return explicit;
  if (ffmpegPath.includes('/') || ffmpegPath.includes(path.sep)) {
    const sibling = path.join(
      path.dirname(ffmpegPath),
      process.platform === 'win32' ? 'ffprobe.exe' : 'ffprobe',
    );
    if (fs.existsSync(sibling)) return sibling;
  }
  return 'ffprobe';
}

async function probeVideo(ffprobe, file) {
  const result = await run(ffprobe, [
    '-v',
    'error',
    '-select_streams',
    'v:0',
    '-show_entries',
    'stream=width,height,avg_frame_rate,r_frame_rate,duration:format=duration',
    '-of',
    'json',
    file,
  ]);
  if (result.code !== 0) return null;
  try {
    const parsed = JSON.parse(result.stdout);
    const stream = parsed.streams?.[0] ?? {};
    const duration = Number(parsed.format?.duration ?? stream.duration);
    const width = Number(stream.width) || 0;
    const height = Number(stream.height) || 0;
    const fps = parseRate(stream.avg_frame_rate) || parseRate(stream.r_frame_rate) || 25;
    return {
      width,
      height,
      fps,
      duration: Number.isFinite(duration) && duration > 0 ? duration : null,
    };
  } catch {
    return null;
  }
}

async function detectEncoder(options) {
  const encoders = await run(options.ffmpeg, ['-hide_banner', '-encoders']);
  if (encoders.code === 0 && /\blibwebp_anim\b/.test(encoders.stdout)) {
    return { mode: 'ffmpeg' };
  }

  const img2webpCandidates = ['img2webp'];
  if (options.ffmpeg.includes('/') || options.ffmpeg.includes(path.sep)) {
    img2webpCandidates.unshift(
      path.join(
        path.dirname(options.ffmpeg),
        process.platform === 'win32' ? 'img2webp.exe' : 'img2webp',
      ),
    );
  }
  for (const candidate of img2webpCandidates) {
    const probe = await run(candidate, ['-version']);
    if (probe.code === 0) return { mode: 'img2webp', img2webp: candidate };
  }

  throw new Error(
    [
      `ffmpeg (${options.ffmpeg}) does not provide the libwebp_anim encoder, and img2webp was not found.`,
      'Install an ffmpeg build with libwebp (e.g. Ubuntu ffmpeg 8.x) or the WebP tools (`img2webp`),',
      'or pass --ffmpeg <path>. Verify with: ffmpeg -hide_banner -encoders | grep -i webp',
    ].join(' '),
  );
}

function evenFloor(value) {
  return Math.max(2, Math.floor(value / 2) * 2);
}

function planConversion({ rawDuration, inWidth, inHeight, inputFps, options }) {
  const width = Math.max(2, options.width);
  const targetWidth = evenFloor(Math.min(width, inWidth));
  const targetHeight = evenFloor(Math.round((inHeight * targetWidth) / inWidth));

  const timeLapse = rawDuration > options.maxSeconds + 0.05;
  if (!timeLapse) {
    const fps = options.fpsMax;
    return {
      timeLapse: false,
      sampleFps: fps,
      playFps: fps,
      step: null,
      targetWidth,
      targetHeight,
      filter: `fps=${fps},scale=${targetWidth}:${targetHeight}:flags=lanczos`,
    };
  }

  const playFps = Math.min(options.fpsMax, TIMELAPSE_PLAY_FPS);
  const targetFrames = Math.max(1, Math.round(options.maxSeconds * playFps));
  const totalFrames = Math.max(1, Math.round(rawDuration * inputFps));
  const step = Math.max(1, Math.ceil(totalFrames / targetFrames));
  const selectedFrames = Math.floor((totalFrames - 1) / step) + 1;
  const sampleFps = Math.min(options.fpsMax, selectedFrames / rawDuration);
  const filter = [
    `select=not(mod(n\\,${step}))`,
    `scale=${targetWidth}:${targetHeight}:flags=lanczos`,
    `setpts=N/(${playFps}*TB)`,
    `fps=${playFps}`,
  ].join(',');
  return {
    timeLapse: true,
    sampleFps,
    playFps,
    step,
    targetFrames,
    selectedFrames,
    targetWidth,
    targetHeight,
    filter,
  };
}

function readU24(buffer, offset) {
  return buffer[offset] | (buffer[offset + 1] << 8) | (buffer[offset + 2] << 16);
}

function inspectWebp(filePath) {
  const buffer = fs.readFileSync(filePath);
  if (
    buffer.length < 16 ||
    buffer.toString('ascii', 0, 4) !== 'RIFF' ||
    buffer.toString('ascii', 8, 12) !== 'WEBP'
  ) {
    return null;
  }
  let offset = 12;
  let width = 0;
  let height = 0;
  let animated = false;
  let frames = 0;
  let durationMs = 0;
  while (offset + 8 <= buffer.length) {
    const fourcc = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const dataOffset = offset + 8;
    if (fourcc === 'VP8X' && size >= 10 && dataOffset + 10 <= buffer.length) {
      animated = (buffer[dataOffset] & 0x02) !== 0;
      width = 1 + readU24(buffer, dataOffset + 4);
      height = 1 + readU24(buffer, dataOffset + 7);
    } else if (fourcc === 'ANMF' && size >= 16 && dataOffset + 16 <= buffer.length) {
      frames += 1;
      durationMs += readU24(buffer, dataOffset + 12);
    } else if (fourcc === 'ANIM') {
      animated = true;
    }
    offset = dataOffset + size + (size % 2);
  }
  return {
    bytes: buffer.length,
    width,
    height,
    frames,
    durationMs,
    animated: animated && frames > 1,
  };
}

function round(value, digits = 2) {
  if (typeof value !== 'number' || !Number.isFinite(value)) return null;
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

function formatDuration(seconds) {
  if (typeof seconds !== 'number' || !Number.isFinite(seconds)) return '?';
  if (seconds >= 60) {
    const minutes = Math.floor(seconds / 60);
    return `${minutes}m${(seconds - minutes * 60).toFixed(1)}s`;
  }
  return `${seconds.toFixed(1)}s`;
}

function formatBytes(bytes) {
  if (typeof bytes !== 'number' || !Number.isFinite(bytes)) return '?';
  if (bytes >= 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
  if (bytes >= 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${bytes} B`;
}

async function convertWithFfmpeg({ rawPath, tmpOut, plan, options }) {
  const result = await run(options.ffmpeg, [
    '-y',
    '-v',
    'error',
    '-i',
    rawPath,
    '-vf',
    plan.filter,
    '-an',
    '-c:v',
    'libwebp_anim',
    '-quality',
    String(options.quality),
    '-loop',
    '0',
    tmpOut,
  ]);
  if (result.code !== 0) {
    throw new Error(
      `ffmpeg failed (exit ${result.code}): ${result.stderr.trim().split('\n').slice(-3).join(' | ')}`,
    );
  }
}

async function convertWithImg2Webp({ rawPath, tmpOut, plan, options, img2webp }) {
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'retrace-media-'));
  try {
    const framePattern = path.join(tmpDir, 'frame-%05d.png');
    const extractFilter = plan.timeLapse
      ? [
          `select=not(mod(n\\,${plan.step}))`,
          `scale=${plan.targetWidth}:${plan.targetHeight}:flags=lanczos`,
        ].join(',')
      : plan.filter;
    const extract = await run(options.ffmpeg, [
      '-y',
      '-v',
      'error',
      '-i',
      rawPath,
      '-vf',
      extractFilter,
      '-fps_mode',
      'passthrough',
      framePattern,
    ]);
    if (extract.code !== 0) {
      throw new Error(
        `ffmpeg frame extraction failed (exit ${extract.code}): ${extract.stderr.trim().split('\n').slice(-3).join(' | ')}`,
      );
    }
    const frames = fs
      .readdirSync(tmpDir)
      .filter((file) => file.endsWith('.png'))
      .sort();
    if (frames.length === 0) throw new Error('ffmpeg produced no frames');

    const delayMs = Math.max(
      10,
      Math.round(1000 / (plan.timeLapse ? plan.playFps : options.fpsMax)),
    );
    const args = ['-loop', '0', '-lossy', '-q', String(options.quality), '-m', '4'];
    for (const frame of frames) {
      args.push('-d', String(delayMs), path.join(tmpDir, frame));
    }
    args.push('-o', tmpOut);
    const encoded = await run(img2webp, args);
    if (encoded.code !== 0) {
      throw new Error(
        `img2webp failed (exit ${encoded.code}): ${encoded.stderr.trim().split('\n').slice(-3).join(' | ')}`,
      );
    }
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
}

let tempCounter = 0;

async function convertItem(item, context) {
  const { options, outDir, encoder, ffprobe } = context;
  const outWebp = path.join(outDir, `${item.name}.webp`);
  const outJson = path.join(outDir, `${item.name}.json`);
  const rawStat = fs.statSync(item.webmPath);

  if (!options.force && fs.existsSync(outWebp) && fs.existsSync(outJson)) {
    const webpStat = fs.statSync(outWebp);
    if (webpStat.size > 0 && webpStat.mtimeMs >= rawStat.mtimeMs) {
      return { status: 'skipped', name: item.name, bytes: webpStat.size };
    }
  }

  const probe = await probeVideo(ffprobe, item.webmPath);
  const metaDurationMs = durationMsFromMeta(item.meta);
  const rawDuration = probe?.duration ?? (metaDurationMs ? metaDurationMs / 1000 : null);
  if (!rawDuration || !(rawDuration > 0)) {
    throw new Error(
      'cannot determine raw duration (ffprobe failed and metadata has no durationMs)',
    );
  }
  const inWidth = probe?.width || Number(item.meta?.video?.width) || 1280;
  const inHeight = probe?.height || Number(item.meta?.video?.height) || 800;
  const inputFps = probe?.fps || 25;
  const plan = planConversion({ rawDuration, inWidth, inHeight, inputFps, options });

  const kind = item.meta?.kind ?? inferKind(item.name);
  const map = item.meta?.map ?? inferMap(item.name) ?? null;
  const scenario = item.meta?.scenario ?? inferScenario(item.name) ?? null;

  tempCounter += 1;
  const tmpOut = path.join(outDir, `.tmp-${item.name}-${process.pid}-${tempCounter}.webp`);
  try {
    if (encoder.mode === 'ffmpeg') {
      await convertWithFfmpeg({ rawPath: item.webmPath, tmpOut, plan, options });
    } else {
      await convertWithImg2Webp({
        rawPath: item.webmPath,
        tmpOut,
        plan,
        options,
        img2webp: encoder.img2webp,
      });
    }
    const stats = inspectWebp(tmpOut);
    if (!stats) throw new Error('converter produced an invalid WebP file');
    if (stats.bytes === 0) throw new Error('converter produced an empty WebP file');

    fs.renameSync(tmpOut, outWebp);
    const actualFrames = stats.frames || (plan.timeLapse ? plan.selectedFrames : null);
    const fallbackDuration = plan.timeLapse
      ? (plan.selectedFrames ?? rawDuration * plan.playFps) / plan.playFps
      : rawDuration;
    const durationSeconds = stats.durationMs > 0 ? stats.durationMs / 1000 : fallbackDuration;
    const effectiveFps =
      stats.frames > 0 && stats.durationMs > 0
        ? round((stats.frames * 1000) / stats.durationMs, 2)
        : null;

    const sidecar = {
      name: item.name,
      kind,
      map,
      scenario,
      media: `${item.name}.webp`,
      width: stats.width || plan.targetWidth,
      height: stats.height || plan.targetHeight,
      bytes: stats.bytes,
      fps: round(plan.playFps, 2),
      sampleFps: round(plan.sampleFps, 3),
      playFps: round(plan.playFps, 2),
      effectiveFps,
      frames: actualFrames,
      duration: round(durationSeconds, 3),
      rawDuration: round(rawDuration, 3),
      timeLapse: plan.timeLapse,
      rawPath: toRepoRelative(item.webmPath),
      rawBytes: rawStat.size,
      rawWidth: inWidth,
      rawHeight: inHeight,
      rawFps: round(inputFps, 2),
      animated: stats.animated,
      encoder: encoder.mode === 'ffmpeg' ? 'ffmpeg-libwebp_anim' : 'img2webp',
      options: {
        maxSeconds: options.maxSeconds,
        width: options.width,
        fpsMax: options.fpsMax,
        quality: options.quality,
      },
      convertedAt: new Date().toISOString(),
      source: item.meta ?? {},
    };
    const tmpJson = path.join(outDir, `.tmp-${item.name}-${process.pid}-${tempCounter}.json`);
    fs.writeFileSync(tmpJson, `${JSON.stringify(sidecar, null, 2)}\n`);
    fs.renameSync(tmpJson, outJson);
    return {
      status: 'converted',
      name: item.name,
      bytes: stats.bytes,
      rawDuration,
      duration: durationSeconds,
      timeLapse: plan.timeLapse,
      playFps: plan.playFps,
      width: sidecar.width,
      height: sidecar.height,
    };
  } finally {
    if (fs.existsSync(tmpOut)) fs.rmSync(tmpOut, { force: true });
  }
}

async function runPool(items, jobs, worker) {
  let nextIndex = 0;
  const results = new Array(items.length);
  const workers = Array.from({ length: Math.min(jobs, items.length) }, async () => {
    while (true) {
      const index = nextIndex;
      nextIndex += 1;
      if (index >= items.length) return;
      results[index] = await worker(items[index], index);
    }
  });
  await Promise.all(workers);
  return results;
}

async function main() {
  let options;
  try {
    options = parseArgv(process.argv.slice(2));
  } catch (error) {
    console.error(`[retrace-media] ${error.message}\n${usage()}`);
    process.exitCode = 2;
    return;
  }
  if (options.help) {
    console.log(usage());
    return;
  }

  const videosDir = resolveFromRoot(options.videosDir);
  const outDir = resolveFromRoot(options.out);
  const ffprobe = resolveFfprobe(options.ffmpeg, options.ffprobe);

  const allItems = scanRawVideos(videosDir);
  if (allItems.length === 0) {
    console.log(
      `[retrace-media] no raw .webm recordings found under ${toRepoRelative(videosDir)} — nothing to convert.`,
    );
    return;
  }
  const items = filterByOnly(allItems, options.only);
  if (items.length === 0) {
    console.warn(
      `[retrace-media] --only matched no videos among ${allItems.length} recording(s) in ${toRepoRelative(videosDir)}; nothing to convert.`,
    );
    return;
  }

  fs.mkdirSync(outDir, { recursive: true });

  const pending = [];
  const preSkipped = [];
  for (const item of items) {
    const outWebp = path.join(outDir, `${item.name}.webp`);
    const outJson = path.join(outDir, `${item.name}.json`);
    const rawStat = fs.statSync(item.webmPath);
    if (!options.force && fs.existsSync(outWebp) && fs.existsSync(outJson)) {
      const webpStat = fs.statSync(outWebp);
      if (webpStat.size > 0 && webpStat.mtimeMs >= rawStat.mtimeMs) {
        preSkipped.push(item);
        continue;
      }
    }
    pending.push(item);
  }

  if (pending.length === 0) {
    console.log(
      `[retrace-media] ${items.length} recording(s): all up-to-date (${preSkipped.length} skipped); use --force to reconvert.`,
    );
    return;
  }

  let encoder;
  try {
    encoder = await detectEncoder(options);
  } catch (error) {
    console.error(`[retrace-media] ${error.message}`);
    process.exitCode = 1;
    return;
  }
  console.log(
    `[retrace-media] ${items.length} recording(s): ${preSkipped.length} up-to-date, ${pending.length} to convert ` +
      `(jobs=${Math.min(options.jobs, pending.length)}, encoder=${encoder.mode === 'ffmpeg' ? 'ffmpeg libwebp_anim' : `img2webp (${encoder.img2webp})`}, ` +
      `max=${options.maxSeconds}s, width=${options.width}, fpsMax=${options.fpsMax}, q=${options.quality})`,
  );

  let completed = 0;
  let failed = 0;
  let convertedBytes = 0;
  const context = { options, outDir, encoder, ffprobe };

  await runPool(pending, options.jobs, async (item) => {
    try {
      const result = await convertItem(item, context);
      completed += 1;
      convertedBytes += result.bytes ?? 0;
      if (result.status === 'skipped') {
        console.log(`[retrace-media] ${item.name}: skipped (up-to-date)`);
      } else {
        console.log(
          `[retrace-media] ${item.name}: ${formatDuration(result.rawDuration)} -> ${formatDuration(result.duration)} ` +
            `(${result.timeLapse ? `time-lapse ${result.playFps} fps` : `${result.playFps} fps`}, ` +
            `${result.width}x${result.height}, ${formatBytes(result.bytes)})`,
        );
      }
    } catch (error) {
      failed += 1;
      console.error(`[retrace-media] ${item.name}: failed — ${error.message}`);
    }
  });

  const total = items.length;
  const skipped = preSkipped.length;
  console.log(
    `[retrace-media] done: converted=${completed} skipped=${skipped} failed=${failed} total=${total}` +
      (convertedBytes > 0 ? ` (new media ${formatBytes(convertedBytes)})` : '') +
      ` -> ${toRepoRelative(outDir)}`,
  );

  if (failed > 0 && !options.allowFailures) {
    process.exitCode = 1;
  }
}

await main();
