import { describe, expect, it } from 'vitest';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import type { ScenarioDoc, ScenarioFormat } from '@/types/scenario';
import {
  findVariantKey,
  initialValueFor,
  oneOfValueForVariant,
} from '@/features/scenario/components/scenarioDocumentEditor/model';
import { useScenarioStore } from '@/stores/scenarioStore';
import { detectScenarioFormat, isRecord } from '../detect';
import { makeBlankScenario } from '../factory';
import { rederiveScenarioDoc } from '../rawSync';
import {
  APOLLO_SCENARIO_FILE_SCHEMA,
  APOLLO_SCENARIO_REGISTRY,
  scenarioSchemaForFormat,
  validateApolloScenarioFile,
} from '../schema/apolloScenario';
import { getValueAtPath, resolveSchemaNode, setAtPath, unsetAtPath } from '../schema';
import type {
  SchemaArrayNode,
  SchemaNode,
  SchemaObjectNode,
  SchemaOneOfNode,
  SchemaRegistry,
} from '../schema';
import { serializeScenario } from '../serialize';

const CORPUS_ROOT = resolve(import.meta.dirname, '../../../../assets/scenario_sets');
const EXPECTED_FILES = 380;

/** Representative files for re-running the same helper through real store actions. */
const STORE_FIDELITY_SAMPLES = [
  '64d33ca5cc88d03284295d74/scenarios/64c8f4120dac19a843fd4c99.json', // classic full
  '665f4cd8d151dbe34bb51fc9/scenarios/6477374fc3480dbe79552358.json', // classic gradeConfig
  '66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad0018901831.json', // os minimal
  '66c448eb7f5c5f38c0745279/scenarios/66ab02aaab7a8024c4c6fb15.json', // os stories
  '69d52dd10e41e17bc62fda1a/scenarios/69d520a3b58e96002b6da07c.json', // os extension blocks
  '66c44a177f5c5f42a774527a/scenarios/66bf11487e05ad00189018f4.json', // os grading config
] as const;

type ScenarioPath = (string | number)[];

type AuthoringBackend = {
  get(path: ScenarioPath): unknown;
  set(path: ScenarioPath, value: unknown): void;
  remove(path: ScenarioPath): void;
};

function collectScenarioFiles(root: string): string[] {
  const out: string[] = [];
  const walk = (dir: string): void => {
    for (const name of readdirSync(dir)) {
      const full = join(dir, name);
      const st = statSync(full);
      if (st.isDirectory()) {
        walk(full);
      } else if (name.endsWith('.json') && name !== 'scenario_set.json' && st.size > 0) {
        out.push(full);
      }
    }
  };
  walk(root);
  return out.sort();
}

function relativeCorpusPath(file: string): string {
  return file.slice(CORPUS_ROOT.length + 1).replaceAll('\\', '/');
}

function describeValue(value: unknown): string {
  const text = JSON.stringify(value);
  if (text === undefined) return String(value);
  return text.length > 160 ? `${text.slice(0, 157)}...` : text;
}

/** 返回两个 JSON 值的第一处差异；完全相等返回 null。 */
function firstDiff(actual: unknown, expected: unknown, path = '$'): string | null {
  if (Object.is(actual, expected)) return null;
  if (Array.isArray(actual) || Array.isArray(expected)) {
    if (!Array.isArray(actual) || !Array.isArray(expected)) {
      return `${path}: ${describeValue(actual)} vs ${describeValue(expected)}`;
    }
    const length = Math.max(actual.length, expected.length);
    for (let i = 0; i < length; i += 1) {
      if (i >= actual.length) {
        return `${path}[${i}]: missing, expected ${describeValue(expected[i])}`;
      }
      if (i >= expected.length) {
        return `${path}[${i}]: unexpected ${describeValue(actual[i])}`;
      }
      const diff = firstDiff(actual[i], expected[i], `${path}[${i}]`);
      if (diff !== null) return diff;
    }
    return null;
  }
  if (isRecord(actual) && isRecord(expected)) {
    const keys = new Set([...Object.keys(actual), ...Object.keys(expected)]);
    for (const key of [...keys].sort()) {
      if (!(key in actual)) {
        return `${path}.${key}: missing, expected ${describeValue(expected[key])}`;
      }
      if (!(key in expected)) {
        return `${path}.${key}: unexpected ${describeValue(actual[key])}`;
      }
      const diff = firstDiff(actual[key], expected[key], `${path}.${key}`);
      if (diff !== null) return diff;
    }
    return null;
  }
  return `${path}: ${describeValue(actual)} vs ${describeValue(expected)}`;
}

function createRawBackend(raw: Record<string, unknown>): AuthoringBackend {
  return {
    get(path) {
      return getValueAtPath(raw, path);
    },
    set(path, value) {
      if (!setAtPath(raw, path, value)) {
        throw new Error(`set rejected path ${path.join('.') || '$'}`);
      }
    },
    remove(path) {
      if (!unsetAtPath(raw, path)) {
        throw new Error(`delete rejected path ${path.join('.') || '$'}`);
      }
    },
  };
}

function createStoreBackend(): AuthoringBackend {
  return {
    get(path) {
      const raw = useScenarioStore.getState().current?.doc.raw;
      if (!raw) throw new Error('scenario store has no active document');
      return getValueAtPath(raw, path);
    },
    set(path, value) {
      useScenarioStore.getState().setDocumentValue(path, value);
    },
    remove(path) {
      useScenarioStore.getState().deleteDocumentValue(path);
    },
  };
}

/**
 * 用与表单控件完全相同的 schema 操作，把空白场景逐步改成 `target`：
 * - 缺字段：用 initialValueFor 初始化后写入；
 * - 多字段：delete 删除（含 oneOf 默认公共字段、空白骨架字段）；
 * - oneOf：findVariantKey 定位分支，必要时 oneOfValueForVariant 切换；
 * - 数组：按表单的「追加初始项 / 删除下标」增删后逐项对齐；
 * - schema 未知字段：走表单 unknown 字段的 ANY 编辑器路径（整值 onSetValue）。
 *
 * 后端既可以是真实 store actions（setDocumentValue/deleteDocumentValue），也可以是
 * 它们内部使用的 setAtPath/unsetAtPath 直接改动 raw；两者使用同一套 schema 操作。
 */
function reconstruct(
  node: SchemaNode | undefined,
  target: unknown,
  path: ScenarioPath,
  registry: SchemaRegistry,
  backend: AuthoringBackend,
): void {
  if (node === undefined) {
    if (firstDiff(backend.get(path), target) !== null) {
      backend.set(path, structuredClone(target));
    }
    return;
  }
  const resolved = resolveSchemaNode(node, registry);
  if (!resolved) {
    throw new Error(`unresolved schema node at ${path.join('.') || '$'}`);
  }

  switch (resolved.kind) {
    case 'any':
      if (firstDiff(backend.get(path), target) !== null) {
        backend.set(path, structuredClone(target));
      }
      return;
    case 'string':
    case 'number':
    case 'boolean':
    case 'enum':
      if (!Object.is(backend.get(path), target)) backend.set(path, target);
      return;
    case 'object':
      reconstructObject(resolved, target, path, registry, backend);
      return;
    case 'oneOf':
      reconstructOneOf(resolved, target, path, registry, backend);
      return;
    case 'array':
      reconstructArray(resolved, target, path, registry, backend);
      return;
    case 'ref':
      throw new Error(`unresolved ref at ${path.join('.') || '$'}`);
  }
}

function reconstructObject(
  node: SchemaObjectNode,
  target: unknown,
  path: ScenarioPath,
  registry: SchemaRegistry,
  backend: AuthoringBackend,
): void {
  if (!isRecord(target)) {
    throw new Error(`expected object target at ${path.join('.') || '$'}`);
  }

  let current = backend.get(path);
  if (!isRecord(current)) {
    if (path.length === 0) throw new Error('root document must be an object');
    backend.set(path, initialValueFor(node, registry));
    current = backend.get(path);
    if (!isRecord(current)) throw new Error(`failed to initialize object at ${path.join('.')}`);
  }

  for (const key of Object.keys(current)) {
    if (!(key in target)) backend.remove([...path, key]);
  }

  for (const [key, targetValue] of Object.entries(target)) {
    const childPath = [...path, key];
    const childNode = node.fields[key];
    if (backend.get(childPath) === undefined) {
      backend.set(
        childPath,
        childNode ? initialValueFor(childNode, registry) : structuredClone(targetValue),
      );
    }
    reconstruct(childNode, targetValue, childPath, registry, backend);
  }
}

function reconstructOneOf(
  node: SchemaOneOfNode,
  target: unknown,
  path: ScenarioPath,
  registry: SchemaRegistry,
  backend: AuthoringBackend,
): void {
  if (!isRecord(target)) {
    throw new Error(`expected oneOf object target at ${path.join('.') || '$'}`);
  }
  const targetVariant = findVariantKey(node, target);
  if (targetVariant === null) {
    throw new Error(`target has no oneOf variant at ${path.join('.') || '$'}`);
  }

  let current = backend.get(path);
  if (!isRecord(current)) {
    backend.set(path, oneOfValueForVariant(node, targetVariant, registry, current));
    current = backend.get(path);
    if (!isRecord(current)) throw new Error(`failed to initialize oneOf at ${path.join('.')}`);
  } else {
    const record = current;
    const presentVariants = Object.keys(node.variants).filter(
      (key) => key in record && record[key] !== undefined,
    );
    const currentVariant = findVariantKey(node, record);
    if (currentVariant !== targetVariant || presentVariants.length !== 1) {
      backend.set(path, oneOfValueForVariant(node, targetVariant, registry, current));
      current = backend.get(path);
      if (!isRecord(current)) throw new Error(`failed to switch oneOf at ${path.join('.')}`);
    }
  }

  // 切换会保留公共字段；目标里没有的公共字段（含默认值）必须删掉。
  for (const key of Object.keys(current)) {
    if (!(key in target)) backend.remove([...path, key]);
  }

  for (const [key, targetValue] of Object.entries(target)) {
    const childPath = [...path, key];
    const childNode = node.variants[key] ?? node.fields?.[key];
    if (backend.get(childPath) === undefined) {
      backend.set(
        childPath,
        childNode ? initialValueFor(childNode, registry) : structuredClone(targetValue),
      );
    }
    reconstruct(childNode, targetValue, childPath, registry, backend);
  }
}

function reconstructArray(
  node: SchemaArrayNode,
  target: unknown,
  path: ScenarioPath,
  registry: SchemaRegistry,
  backend: AuthoringBackend,
): void {
  if (!Array.isArray(target)) {
    throw new Error(`expected array target at ${path.join('.') || '$'}`);
  }

  let current = backend.get(path);
  if (!Array.isArray(current)) {
    backend.set(path, initialValueFor(node, registry));
    current = backend.get(path);
    if (!Array.isArray(current)) throw new Error(`failed to initialize array at ${path.join('.')}`);
  }

  while (current.length > target.length) {
    backend.remove([...path, current.length - 1]);
    current = backend.get(path);
    if (!Array.isArray(current)) throw new Error(`array vanished at ${path.join('.')}`);
  }
  while (current.length < target.length) {
    backend.set(path, [...current, initialValueFor(node.items, registry)]);
    current = backend.get(path);
    if (!Array.isArray(current)) throw new Error(`array vanished at ${path.join('.')}`);
  }

  for (let i = 0; i < target.length; i += 1) {
    reconstruct(node.items, target[i], [...path, i], registry, backend);
  }
}

interface ReconstructFailure {
  file: string;
  kind: 'raw' | 'serialize' | 'validation' | 'error';
  detail: string;
}

function reconstructFile(
  file: string,
  source: Record<string, unknown>,
  format: ScenarioFormat,
  backendKind: 'raw' | 'store',
): ReconstructFailure[] {
  const rel = relativeCorpusPath(file);
  const failures: ReconstructFailure[] = [];

  const doc = makeBlankScenario(format);
  let backend: AuthoringBackend;
  if (backendKind === 'store') {
    useScenarioStore.getState().openScenario({
      key: rel,
      filename: basename(file),
      doc,
    });
    backend = createStoreBackend();
  } else {
    backend = createRawBackend(doc.raw);
  }

  const registry: SchemaRegistry = {
    ...APOLLO_SCENARIO_REGISTRY,
    Scenario: scenarioSchemaForFormat(format),
  };

  let finalDoc: ScenarioDoc;
  try {
    reconstruct(APOLLO_SCENARIO_FILE_SCHEMA, source, [], registry, backend);
    if (backendKind === 'store') {
      const active = useScenarioStore.getState().current;
      if (!active) {
        failures.push({ file: rel, kind: 'error', detail: 'active scenario disappeared' });
        return failures;
      }
      finalDoc = active.doc;
    } else {
      // Direct raw mutations skip per-action re-derivation (the store's expensive step);
      // re-derive once here so serializeScenario sees the same normalized fields.
      rederiveScenarioDoc(doc);
      finalDoc = doc;
    }
  } catch (error) {
    failures.push({
      file: rel,
      kind: 'error',
      detail: error instanceof Error ? error.message : String(error),
    });
    return failures;
  }

  if (finalDoc.format !== format) {
    failures.push({
      file: rel,
      kind: 'error',
      detail: `format changed: ${finalDoc.format} !== ${format}`,
    });
  }

  const rawDiff = firstDiff(finalDoc.raw, source);
  if (rawDiff !== null) failures.push({ file: rel, kind: 'raw', detail: rawDiff });

  let serialized: Record<string, unknown> | null = null;
  try {
    serialized = serializeScenario(finalDoc);
  } catch (error) {
    failures.push({
      file: rel,
      kind: 'serialize',
      detail: `serialize threw: ${error instanceof Error ? error.message : String(error)}`,
    });
  }
  if (serialized) {
    const serializedDiff = firstDiff(serialized, finalDoc.raw);
    if (serializedDiff !== null) {
      failures.push({ file: rel, kind: 'serialize', detail: serializedDiff });
    }
  }

  const diagnostics = validateApolloScenarioFile(finalDoc.raw).filter(
    (diagnostic) => diagnostic.severity === 'error' || diagnostic.code === 'unknown-key',
  );
  if (diagnostics.length > 0) {
    const sample = diagnostics
      .slice(0, 5)
      .map((diagnostic) => `${diagnostic.code} ${diagnostic.path}: ${diagnostic.message}`)
      .join('; ');
    failures.push({
      file: rel,
      kind: 'validation',
      detail: `${diagnostics.length} diagnostic(s): ${sample}`,
    });
  }

  return failures;
}

const hasCorpus = existsSync(CORPUS_ROOT);
const describeIfCorpus = hasCorpus ? describe : describe.skip;

describeIfCorpus('full-corpus GUI authoring reconstruction (assets/scenario_sets)', () => {
  const files = hasCorpus ? collectScenarioFiles(CORPUS_ROOT) : [];

  it('collects all 380 scenario JSON files', () => {
    expect(files).toHaveLength(EXPECTED_FILES);
  });

  it('reconstructs every corpus scenario from makeBlankScenario via form/schema operations only', () => {
    const failures: ReconstructFailure[] = [];
    let reconstructed = 0;

    for (const file of files) {
      let source: Record<string, unknown>;
      try {
        const parsed: unknown = JSON.parse(readFileSync(file, 'utf-8'));
        if (!isRecord(parsed)) {
          failures.push({
            file: relativeCorpusPath(file),
            kind: 'error',
            detail: 'top-level JSON is not an object',
          });
          continue;
        }
        source = parsed;
      } catch (error) {
        failures.push({
          file: relativeCorpusPath(file),
          kind: 'error',
          detail: `JSON parse failed: ${error instanceof Error ? error.message : String(error)}`,
        });
        continue;
      }

      const format = detectScenarioFormat(source);
      if (!format) {
        failures.push({
          file: relativeCorpusPath(file),
          kind: 'error',
          detail: 'detectScenarioFormat returned null',
        });
        continue;
      }

      try {
        failures.push(...reconstructFile(file, source, format, 'raw'));
      } catch (error) {
        failures.push({
          file: relativeCorpusPath(file),
          kind: 'error',
          detail: error instanceof Error ? `${error.message}\n${error.stack ?? ''}` : String(error),
        });
      }
      reconstructed += 1;
    }

    if (failures.length > 0) {
      const summary = failures
        .slice(0, 20)
        .map((failure) => `[${failure.kind}] ${failure.file}: ${failure.detail}`)
        .join('\n');
      throw new Error(
        `${failures.length} failure(s) across ${reconstructed} reconstructed files:\n${summary}`,
      );
    }

    expect(reconstructed).toBe(EXPECTED_FILES);
  }, 120_000);

  it('matches real store setDocumentValue/deleteDocumentValue actions on representative files', () => {
    const failures: ReconstructFailure[] = [];
    let checked = 0;
    for (const rel of STORE_FIDELITY_SAMPLES) {
      const file = join(CORPUS_ROOT, rel);
      if (!existsSync(file)) {
        failures.push({ file: rel, kind: 'error', detail: 'sample file missing' });
        continue;
      }
      const parsed: unknown = JSON.parse(readFileSync(file, 'utf-8'));
      if (!isRecord(parsed)) {
        failures.push({ file: rel, kind: 'error', detail: 'top-level JSON is not an object' });
        continue;
      }
      const format = detectScenarioFormat(parsed);
      if (!format) {
        failures.push({ file: rel, kind: 'error', detail: 'detectScenarioFormat returned null' });
        continue;
      }
      failures.push(...reconstructFile(file, parsed, format, 'store'));
      checked += 1;
      useScenarioStore.temporal.getState().clear();
    }
    useScenarioStore.getState().closeScenario();
    useScenarioStore.temporal.getState().clear();

    if (failures.length > 0) {
      const summary = failures
        .slice(0, 20)
        .map((failure) => `[${failure.kind}] ${failure.file}: ${failure.detail}`)
        .join('\n');
      throw new Error(`${failures.length} store-backed failure(s):\n${summary}`);
    }
    expect(checked).toBe(STORE_FIDELITY_SAMPLES.length);
  });
});
