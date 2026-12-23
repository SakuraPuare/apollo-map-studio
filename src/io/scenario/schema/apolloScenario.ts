import type { ScenarioFormat } from '@/types/scenario';
import { arr, int, obj, protoFields, refNode, str } from './builders';
import { CLASSIC_SCENARIO_FIELDS, CLASSIC_SCHEMA_REGISTRY } from './classicSchema';
import { EXTENSION_SCENARIO_FIELDS } from './extensionSchema';
import { GRADING_SCHEMA_REGISTRY } from './gradingSchema';
import { DEFAULT_GRADE_CONFIG_PATH } from './gradingDefaults';
import { IMPORTED_SCHEMA_REGISTRY } from './importedSchema';
import { OSC_COMMON_REGISTRY } from './oscCommon';
import { OSC_ENTITY_REGISTRY } from './oscEntities';
import { OSC_POSITION_REGISTRY } from './oscPosition';
import { OSC_SCENARIO_REGISTRY, SCENARIO_OS_PROTO_FIELDS } from './oscScenario';
import { OSC_STORYBOARD_REGISTRY } from './oscStoryboard';
import { validateScenarioObject } from './rules';
import type { SchemaRegistry } from './types';
import { validateSchema } from './validation';

/**
 * `scenario` 对象：scenario.proto 的 OpenSCENARIO 风格字段 +
 * classic 旧字段 + 语料扩展块，全部使用 Apollo scenario JSON 的 camelCase key。
 */
export const APOLLO_SCENARIO_SCHEMA = obj(
  {
    ...protoFields(SCENARIO_OS_PROTO_FIELDS),
    ...CLASSIC_SCENARIO_FIELDS,
    ...EXTENSION_SCENARIO_FIELDS,
  },
  {
    description:
      'Apollo scenario body: OpenSCENARIO-style proto fields + classic legacy fields + extension blocks',
    custom: validateScenarioObject,
  },
);

/** 完整场景文件（集合导出 wrapper）。 */
export const APOLLO_SCENARIO_FILE_SCHEMA = obj(
  {
    id: str({ required: true }),
    authorName: str(),
    createTime: str(),
    descriptionEn: str(),
    descriptionEnTokens: arr(str(), { default: [] }),
    mapId: str({ default: '' }),
    number: int(),
    scenario: refNode('Scenario', { required: true }),
    tags: arr(str(), { default: [] }),
    time: str(),
    type: str({ default: 'worldsim', description: 'Scenario type, e.g. "worldsim"' }),
  },
  { description: 'Apollo scenario file wrapper (MongoDB/export shape)' },
);

export const APOLLO_SCENARIO_REGISTRY: SchemaRegistry = {
  ...OSC_COMMON_REGISTRY,
  ...OSC_POSITION_REGISTRY,
  ...OSC_ENTITY_REGISTRY,
  ...OSC_STORYBOARD_REGISTRY,
  ...OSC_SCENARIO_REGISTRY,
  ...IMPORTED_SCHEMA_REGISTRY,
  ...CLASSIC_SCHEMA_REGISTRY,
  ...GRADING_SCHEMA_REGISTRY,
  Scenario: APOLLO_SCENARIO_SCHEMA,
};

export function validateApolloScenarioFile(value: unknown) {
  return validateSchema(value, APOLLO_SCENARIO_FILE_SCHEMA, APOLLO_SCENARIO_REGISTRY);
}

export function validateApolloScenarioBody(value: unknown) {
  return validateSchema(value, 'Scenario', APOLLO_SCENARIO_REGISTRY);
}

function createDefaultOpenScenario(): Record<string, unknown> {
  return {
    roadNetwork: {
      logicFile: { filepath: '' },
      trafficLights: [],
    },
    entities: { scenarioObjects: [] },
    storyboard: {
      init: { actions: { privates: [] } },
      stories: [],
      stopTrigger: {
        conditionGroups: [
          {
            conditions: [
              {
                conditionEdge: 'none',
                name: 'end',
                byValueCondition: {
                  simulationTimeCondition: { rule: 'greaterOrEqual', value: 100 },
                },
              },
            ],
          },
        ],
      },
    },
    autoCarInfo: {
      start: { x: 0, y: 0 },
      end: { x: 0, y: 0 },
    },
    gradingConfigInfo: {
      baseGradeConfigFile: DEFAULT_GRADE_CONFIG_PATH,
    },
  };
}

function createDefaultClassicScenario(): Record<string, unknown> {
  return {
    start: { x: 0, y: 0, heading: 0 },
    end: { x: 0, y: 0 },
    mapDir: '',
    agent: [],
    trafficLights: [],
    simulatorTime: 100,
    baseGradeConfigFile: DEFAULT_GRADE_CONFIG_PATH,
    deselectDefaultMetric: ['Checkpoint'],
  };
}

/** 生成一份可被 schema 校验通过的空白场景文件（OS 或 classic 骨架）。 */
export function createDefaultDocument(format: ScenarioFormat): Record<string, unknown> {
  const scenario =
    format === 'openscenario' ? createDefaultOpenScenario() : createDefaultClassicScenario();
  return {
    id: '',
    mapId: '',
    type: 'worldsim',
    tags: [],
    descriptionEnTokens: [],
    scenario,
  };
}
