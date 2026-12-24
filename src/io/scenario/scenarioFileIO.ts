import { pickFile, downloadBlob } from '@/io/fileIO';
import type { RoadNetworkResolver } from '@/io/opendrive/resolver';
import { tryParseScenario } from './parse';
import { serializeScenario } from './serialize';
import { importXosc } from './xosc';
import type { ScenarioDiagnostic, ScenarioDoc } from '@/types/scenario';

/** 场景文件（JSON / .xosc）单文件大小上限（字节）。超出则跳过，避免主线程同步解析卡死 UI。
 *  真实语料最大约数百 KB，16 MB 留足余量。 */
const MAX_SCENARIO_BYTES = 16 * 1024 * 1024;

/** 是否为可加载的场景文件（Apollo JSON 场景或 OpenSCENARIO .xosc/.xml）。 */
export function isSupportedScenarioFileName(fileName: string): boolean {
  return /\.(json|xosc|xml)$/i.test(fileName);
}

export interface ScenarioFileFailure {
  filename: string;
  reason: string;
}

export interface ScenarioReadOptions {
  /** OpenDRIVE 路网 resolver，用于 .xosc 的 RoadPosition/LanePosition 等位置解析。 */
  resolver?: RoadNetworkResolver;
  /** 用于 .xosc GeoPosition 反投影与渲染的世界投影（proj4 字符串）。 */
  projString?: string;
}

export interface ScenarioFileLoadSuccess {
  doc: ScenarioDoc;
  diagnostics: ScenarioDiagnostic[];
  sourceKind: 'json' | 'xosc';
  xoscVersion?: string;
}

type ScenarioFileLoadResult = ScenarioFileLoadSuccess | { failed: ScenarioFileFailure };

/** 打开场景文件选择器（单选；纯文件 IO，不触碰任何 store/UI 状态）。 */
export function pickScenarioFile(): Promise<File | null> {
  return pickFile('application/json,.json,application/xml,.xosc,.xml,text/xml');
}

/**
 * 读取并解析单个场景文件：大小上限 → 文本 → JSON 或 XML(.xosc) 解析。
 * JSON 走 Apollo 原生场景格式；.xosc 先经 ASAM OpenSCENARIO 导入器转为 Apollo
 * scenario JSON，再进入同一归一化解析路径。不依赖 store/UI；失败返回可展示信息。
 */
export async function readScenarioFile(
  file: Pick<File, 'name' | 'size' | 'text'>,
  options: ScenarioReadOptions = {},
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
    if (/\.(xosc|xml)$/i.test(file.name) || /^\s*</.test(text)) {
      const result = importXosc(text, {
        resolver: options.resolver,
        projString: options.projString,
        filename: file.name,
      });
      const doc = tryParseScenario(result.document);
      if (!doc) {
        const error = result.diagnostics.find((d) => d.severity === 'error');
        return {
          failed: {
            filename: file.name,
            reason: error ? `${error.code}: ${error.message}` : 'not a recognized scenario file',
          },
        };
      }
      return {
        doc,
        diagnostics: result.diagnostics,
        sourceKind: 'xosc',
        xoscVersion: result.xoscVersion,
      };
    }
    const json = JSON.parse(text);
    const doc = tryParseScenario(json);
    if (!doc) {
      return { failed: { filename: file.name, reason: 'not a recognized scenario file' } };
    }
    return { doc, diagnostics: [], sourceKind: 'json' };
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
