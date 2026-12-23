import { pickFiles, downloadBlob } from '@/io/fileIO';
import { tryParseScenario } from './parse';
import { serializeScenario } from './serialize';
import type { ScenarioDoc } from '@/types/scenario';

/** 场景 JSON 单文件大小上限（字节）。超出则跳过，避免主线程同步 JSON.parse 卡死 UI。
 *  真实语料最大约数百 KB，16 MB 留足余量。 */
const MAX_SCENARIO_BYTES = 16 * 1024 * 1024;

export interface ScenarioFileFailure {
  filename: string;
  reason: string;
}

type ScenarioFileLoadResult = { doc: ScenarioDoc } | { failed: ScenarioFileFailure };

/** 打开场景文件选择器（纯文件 IO，不触碰任何 store/UI 状态）。 */
export async function pickScenarioFiles(): Promise<File[]> {
  return pickFiles('application/json,.json');
}

/**
 * 读取并解析单个场景文件：大小上限 → 文本 → JSON.parse → 单次格式识别与解析。
 * 不依赖 store/UI；失败时返回可展示的 { filename, reason }。
 */
export async function readScenarioFile(
  file: Pick<File, 'name' | 'size' | 'text'>,
): Promise<ScenarioFileLoadResult> {
  try {
    if (file.size > MAX_SCENARIO_BYTES) {
      return {
        failed: {
          filename: file.name,
          reason: `file too large (${(file.size / 1024 / 1024).toFixed(1)} MB > 16 MB)`,
        },
      };
    }
    const text = await file.text();
    const json = JSON.parse(text);
    const doc = tryParseScenario(json);
    if (!doc) {
      return { failed: { filename: file.name, reason: 'not a recognized scenario file' } };
    }
    return { doc };
  } catch (err) {
    return {
      failed: {
        filename: file.name,
        reason: err instanceof Error ? err.message : String(err),
      },
    };
  }
}

/** 序列化场景为与下载文件一致的格式化 JSON 文本。 */
function serializeScenarioDocument(doc: ScenarioDoc): string {
  return JSON.stringify(serializeScenario(doc), null, 2);
}

/** 序列化并触发浏览器下载。 */
export function downloadScenarioDocument(filename: string, doc: ScenarioDoc): void {
  const blob = new Blob([serializeScenarioDocument(doc)], { type: 'application/json' });
  downloadBlob(blob, filename);
}
