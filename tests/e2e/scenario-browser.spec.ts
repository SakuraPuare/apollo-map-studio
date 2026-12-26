import { readFileSync } from 'node:fs';
import type { Locator, Page } from '@playwright/test';
import { expect, test } from './fixtures/app';
import { selectors } from './helpers/selectors';
import type { AmsE2EApp } from './helpers/app';

const EXPORTED_SCENARIO_NOTICE = 'Exported current scenario and map';

const OPEN_SCENARIO = {
  id: 'open-fixture',
  type: 'worldsim',
  mapId: 'scenario-e2e-map',
  tags: ['e2e'],
  scenario: {
    roadNetwork: {
      logicFile: { filepath: 'modules/map/data/scenario_e2e' },
      trafficLights: [
        {
          id: 'signal_main',
          location: { x: 12, y: 4 },
          triggerType: 'TIME',
          triggerValue: 3,
          initialState: { color: 'GREEN' },
          stateGroup: [
            { color: 'GREEN', keepTime: 3 },
            { color: 'RED', keepTime: 5 },
          ],
        },
      ],
    },
    entities: {
      scenarioObjects: [
        {
          name: 'car_alpha',
          id: 101,
          entityObject: {
            vehicle: {
              vehicleCategory: 'car',
              boundingBox: { dimensions: { length: 4.5, width: 2, height: 1.6 } },
            },
          },
        },
        {
          name: 'person_beta',
          id: 102,
          entityObject: {
            pedestrian: {
              pedestrianCategory: 'pedestrian',
              boundingBox: { dimensions: { length: 0.5, width: 0.5, height: 1.8 } },
            },
          },
        },
      ],
    },
    storyboard: {
      init: {
        actions: {
          privates: [
            {
              entityRef: { entityRef: 'car_alpha' },
              privateActions: [
                {
                  teleportAction: {
                    position: { worldPosition: { x: 1, y: 1, h: 0 } },
                  },
                },
                {
                  longitudinalAction: {
                    speedAction: {
                      speedActionDynamics: {
                        dynamicsDimension: 'distance',
                        dynamicsShape: 'linear',
                        value: 0,
                      },
                      speedActionTarget: { absoluteTargetSpeed: { value: 4 } },
                    },
                  },
                },
                {
                  routingAction: {
                    followTrajectoryAction: {
                      trajectoryRef: {
                        trajectory: {
                          shape: {
                            polyline: {
                              vertices: [
                                { position: { worldPosition: { x: 1, y: 1, h: 0 } } },
                                { position: { worldPosition: { x: 8, y: 1, h: 0 } } },
                              ],
                            },
                          },
                        },
                      },
                    },
                  },
                },
              ],
            },
            {
              entityRef: { entityRef: 'person_beta' },
              privateActions: [
                {
                  teleportAction: {
                    position: { worldPosition: { x: 3, y: 2, h: 1.57 } },
                  },
                },
              ],
            },
          ],
        },
      },
      stories: [],
      stopTrigger: {
        conditionGroups: [
          {
            conditions: [
              {
                name: 'end',
                conditionEdge: 'none',
                byValueCondition: {
                  simulationTimeCondition: { rule: 'greaterOrEqual', value: 30 },
                },
              },
            ],
          },
        ],
      },
    },
    autoCarInfo: {
      start: { x: 0, y: 0, heading: 0 },
      end: { x: 20, y: 0 },
      routingRequest: { waypoint: [] },
      startVelocity: 0,
    },
  },
};

const CLASSIC_SCENARIO = {
  id: 'classic-fixture',
  type: 'worldsim',
  mapId: 'scenario-e2e-map',
  tags: ['e2e'],
  scenario: {
    start: { x: 0, y: 0, heading: 0 },
    end: { x: 15, y: 0 },
    name: 'Classic Authored',
    mapDir: 'modules/map/data/scenario_e2e',
    simulatorTime: 45,
    agent: [
      {
        id: 202,
        type: 'VEHICLE',
        length: 4.2,
        width: 1.9,
        height: 1.5,
        startPosition: { x: 2, y: 3, heading: 0, speed: 2 },
        startVelocity: 2,
        motiontype: 'TRACKED',
        triggerType: 'TIME',
        startDistance: 1,
        trackedPoint: [
          { x: 2, y: 3, speed: 2 },
          { x: 10, y: 3, speed: 2 },
        ],
      },
    ],
    trafficLights: [],
  },
};

const FOLLOW_LEADING_VEHICLE_XOSC = readFileSync(
  new URL('../../src/io/scenario/__fixtures__/xosc/FollowLeadingVehicle.xosc', import.meta.url),
  'utf8',
);

const MISSING_ROADNETWORK_SCENARIO = {
  id: 'missing-road-network',
  type: 'worldsim',
  scenario: {
    entities: {},
    storyboard: {
      init: { actions: {} },
      stopTrigger: {
        conditionGroups: [
          {
            conditions: [
              {
                name: 'end',
                conditionEdge: 'none',
                byValueCondition: {
                  simulationTimeCondition: { rule: 'greaterOrEqual', value: 30 },
                },
              },
            ],
          },
        ],
      },
    },
    autoCarInfo: { start: { x: 1, y: 2, heading: 0 }, end: { x: 3, y: 4 } },
  },
};

const WRAPPER_METADATA_SCENARIO = {
  ...OPEN_SCENARIO,
  id: 'wrapper-fixture',
  authorName: 'fixture-author',
  createTime: '2026-02-01T10:00:00Z',
  descriptionEn: 'Wrapper metadata fixture',
  descriptionEnTokens: ['wrapper-token'],
  number: 42,
  time: '2026-02-01T10:00:00Z',
  scenario: {
    ...OPEN_SCENARIO.scenario,
    name: 'Authored Scenario Name',
  },
};

test.describe('ScenarioBrowser scene E2E', () => {
  test.beforeEach(async ({ ams }) => {
    await ams.gotoWorkspace();
    await installDownloadTextCapture(ams.page);
    installScenarioDialogHandler(ams.page);
    expect(await ams.readMockState()).toMatchObject({ downloads: [], pickerRequests: [] });
  });

  test('switches scene mode, opens Scenarios, and verifies Timeline/ToolStrip linkage', async ({
    ams,
  }) => {
    const { page } = ams;

    await expect(page.locator(selectors.workspace.panel('timeline'))).toHaveCount(0);
    await expect(page.locator(selectors.activity.button('scenarios'))).toHaveCount(0);
    await expect(page.locator(selectors.activity.button('layers'))).toBeVisible();
    await expect(page.locator(selectors.mode.button('drawing'))).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.getByTestId('action-defaultMode')).toBeVisible();
    await expect(page.getByTestId('element-lane')).toBeVisible();
    await expect(page.getByTestId('scene-tool-placeVehicle')).toHaveCount(0);
    await assertViewMenuItem(page, 'view:timeline', false);
    await assertViewMenuItem(page, 'view:scenarios', false);

    await switchAppMode(ams, 'scene');
    await expect(page.locator(selectors.mode.button('scene'))).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    const timeline = timelinePanel(page);
    await expect(timeline).toBeVisible();
    await expect(timeline).toContainText('00:00.00');
    await expect(timeline).toContainText('01:40.00');
    await expect(timeline.getByText('Ego', { exact: true })).toBeVisible();
    await expect(timeline.locator('[title="start @ 0.00s"]')).toBeVisible();
    await expect(timeline.locator('[title="end @ 100.00s"]')).toBeVisible();
    await expect(page.locator(selectors.activity.button('scenarios'))).toBeVisible();
    await expect(page.locator(selectors.activity.button('layers'))).toBeVisible();
    for (const tool of [
      'select',
      'placeVehicle',
      'placePedestrian',
      'placeBicycle',
      'placeStatic',
      'placeTrafficLight',
      'drawTrajectory',
      'setEgoStart',
      'setEgoEnd',
      'addWaypoint',
    ]) {
      await expect(page.getByTestId(`scene-tool-${tool}`)).toBeVisible();
    }
    await expect(page.getByTestId('scene-tool-select')).toHaveAttribute('aria-pressed', 'true');
    await expect(page.getByTestId('element-lane')).toHaveCount(0);
    await expect(page.getByTestId('action-defaultMode')).toHaveCount(0);
    await expect(page.getByTestId('action-connectLanes')).toHaveCount(0);
    await expect(page.getByTestId('action-boundaryBrush')).toHaveCount(0);
    await expect(page.getByTestId('scene-tool-placeVehicle')).toBeEnabled();
    await expect(page.getByTestId('scene-tool-select')).toBeEnabled();
    await expect(page.getByTestId('scene-tools-empty-hint')).toHaveCount(0);
    await assertViewMenuItem(page, 'view:timeline', true);
    await assertViewMenuItem(page, 'view:scenarios', true);

    const browser = await openScenarioBrowser(ams);
    await expectScenarioSummary(browser, 'untitled-openscenario.json', {
      dirty: false,
      counts: '0 0',
    });
    await expect(browser.getByTestId('scenario-reference-map')).toContainText('No reference map');
    await expect(browser.getByRole('button', { name: /^Open Scenario$/ })).toHaveCount(0);
    await expect(browser.getByRole('button', { name: /^New$/ })).toHaveCount(0);
    await expect(browser.getByRole('button', { name: /^Export$/ })).toHaveCount(0);
    await expect(browser.getByRole('combobox', { name: 'New scenario format' })).toHaveCount(0);
    await expect(browser.getByRole('button', { name: /Import map/i })).toHaveCount(0);

    await switchAppMode(ams, 'drawing');
    await expect(page.locator(selectors.mode.button('drawing'))).toHaveAttribute(
      'aria-pressed',
      'true',
    );
    await expect(page.locator(selectors.workspace.panel('timeline'))).toHaveCount(0);
    await expect(page.locator(selectors.activity.button('scenarios'))).toHaveCount(0);
    await expect(page.getByTestId('action-defaultMode')).toBeVisible();
    await expect(page.getByTestId('element-lane')).toBeVisible();
    await expect(page.getByTestId('scene-tool-placeVehicle')).toHaveCount(0);
    await expect(page.getByTestId('scene-tool-drawTrajectory')).toHaveCount(0);
    await expect(page.getByTestId('scene-tool-setEgoStart')).toHaveCount(0);
    await expect(page.getByRole('button', { name: /^Open Scenario$/ })).toHaveCount(0);
    await assertViewMenuItem(page, 'view:timeline', false);
    await assertViewMenuItem(page, 'view:scenarios', false);
  });

  test('creates openscenario and classic scenarios replacing the current one and exports', async ({
    ams,
  }) => {
    const browser = await openScenarioBrowser(ams);
    const { page } = ams;

    await createNewScenario(ams, 'openscenario');
    await chooseDefaultProjection(page);
    await expect(browser.getByText('Created empty scenario (openscenario)')).toBeVisible();
    await expectScenarioSummary(browser, 'untitled-openscenario.json', {
      dirty: true,
      counts: '0 0',
    });
    await expect(page.getByTestId('scene-tool-placeVehicle')).toBeEnabled();
    await expect(page.getByTestId('scene-tools-empty-hint')).toHaveCount(0);

    await exportScenarioFromMenu(ams);
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    await expectDownloads(ams, ['untitled-openscenario.json']);
    const openScenarioDownloads = await expectDownloadTexts(page, ['untitled-openscenario.json']);
    expectBlankOpenScenarioExport(openScenarioDownloads[0]!.text);
    await expectScenarioSummary(browser, 'untitled-openscenario.json', {
      dirty: false,
      counts: '0 0',
    });

    await createNewScenario(ams, 'classic');
    await expect(browser.getByText('Created empty scenario (classic)')).toBeVisible();
    await expectScenarioSummary(browser, 'untitled-classic.json', {
      dirty: true,
      counts: '0 0',
    });
    await expect(browser.getByTestId('scenario-title')).toHaveText('untitled-classic.json');

    await exportScenarioFromMenu(ams);
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    await expectDownloads(ams, ['untitled-openscenario.json', 'untitled-classic.json']);
    const newScenarioDownloads = await expectDownloadTexts(page, [
      'untitled-openscenario.json',
      'untitled-classic.json',
    ]);
    expectClassicExport(newScenarioDownloads[1]!.text);
  });

  test('starts scenario authoring from the File menu and saves with the stage shortcut', async ({
    ams,
  }) => {
    const { page } = ams;
    await expect(page.locator(selectors.status.field('app-mode'))).toHaveText('Drawing');

    await openFileMenuAction(ams, 'newScenario');
    const dialog = page.getByTestId('new-scenario-dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByTestId('new-scenario-create').click();
    await expect(dialog).toHaveCount(0);
    await chooseDefaultProjection(page);

    await expect(page.locator(selectors.status.field('app-mode'))).toHaveText('Scene');
    const browser = scenarioBrowser(page);
    await expect(browser.getByTestId('scenario-summary')).toBeVisible();
    await expectScenarioSummary(browser, 'untitled-openscenario.json', {
      dirty: true,
      counts: '0 0',
    });
    await expect(browser.getByText('Created empty scenario (openscenario)')).toBeVisible();
    await expect(page.getByTestId('status-scenario-dirty')).toBeVisible();

    await page.keyboard.press('Control+s');
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    await expectDownloads(ams, ['untitled-openscenario.json']);
    await expectScenarioSummary(browser, 'untitled-openscenario.json', {
      dirty: false,
      counts: '0 0',
    });
    await expect(page.getByTestId('status-scenario-dirty')).toHaveCount(0);
  });

  test('loads scenario fixtures replacing the current one, closes it, and exports', async ({
    ams,
  }) => {
    const browser = await openScenarioBrowser(ams);
    const { page } = ams;

    await createNewScenario(ams, 'openscenario');
    await chooseDefaultProjection(page);
    await expectScenarioSummary(browser, 'untitled-openscenario.json', {
      dirty: true,
      counts: '0 0',
    });

    await ams.setNextPickerFiles([scenarioFile('open-fixture.json', OPEN_SCENARIO)]);
    await openScenarioFromMenu(ams, { projection: 'choose' });

    await expect(browser.getByText('Loaded open-fixture.json')).toBeVisible();
    await expectPickerRequests(ams, [
      {
        accept: 'application/json,.json,application/xml,.xosc,.xml,text/xml',
        multiple: false,
        names: ['open-fixture.json'],
      },
    ]);

    await expectScenarioSummary(browser, 'open-fixture.json', {
      dirty: false,
      counts: '2 1',
    });
    await expect(browser.getByText('Obstacles (2)', { exact: true })).toBeVisible();
    await expect(
      browser.getByRole('button', { name: /^car_alpha · vehicle\s+moving$/ }),
    ).toBeVisible();
    await expect(browser.getByRole('button', { name: /^person_beta · pedestrian$/ })).toBeVisible();
    await expect(browser.getByText('signal_main')).toBeVisible();
    await expect(timelinePanel(ams.page)).toContainText('00:30.00');

    await exportScenarioFromMenu(ams);
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    await expectDownloads(ams, ['open-fixture.json']);
    const [download] = await expectDownloadTexts(ams.page, ['open-fixture.json']);
    expectOpenScenarioExport(download!.text);

    await ams.setNextPickerFiles([scenarioFile('classic-fixture.json', CLASSIC_SCENARIO)]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(browser.getByText('Loaded classic-fixture.json')).toBeVisible();
    await expectScenarioSummary(browser, 'classic-fixture.json', {
      dirty: false,
      counts: '1 0',
    });
    await expect(browser.getByText('Obstacles (1)', { exact: true })).toBeVisible();
    await expect(browser.getByRole('button', { name: /^202 · vehicle\s+moving$/ })).toBeVisible();
    await expect(timelinePanel(ams.page)).toContainText('00:45.00');

    await exportScenarioFromMenu(ams);
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    await expectDownloads(ams, ['open-fixture.json', 'classic-fixture.json']);
    const downloads = await expectDownloadTexts(ams.page, [
      'open-fixture.json',
      'classic-fixture.json',
    ]);
    expectLoadedClassicExport(downloads[1]!.text);

    await browser.getByRole('button', { name: 'Close scenario' }).click();
    await expect(page.locator(selectors.status.field('app-mode'))).toHaveText('Drawing');
    await expect(page.locator(selectors.activity.button('scenarios'))).toHaveCount(0);
    await expect(page.locator(selectors.workspace.panel('timeline'))).toHaveCount(0);
    await expect(page.getByTestId('scenario-summary')).toHaveCount(0);

    await switchAppMode(ams, 'scene');
    await ams.openActivityPanel('scenarios');
    await expectScenarioSummary(scenarioBrowser(page), 'untitled-openscenario.json', {
      dirty: false,
      counts: '0 0',
    });
  });

  test('covers picker cancel, dialog cancel, projection cancel, and load error paths', async ({
    ams,
  }) => {
    const browser = await openScenarioBrowser(ams);
    const { page } = ams;
    const accept = 'application/json,.json,application/xml,.xosc,.xml,text/xml';
    const untitled = { dirty: false, counts: '0 0' };

    await ams.setNextPickerFiles([]);
    await openScenarioFromMenu(ams, { projection: 'none' });
    await expect(page.getByRole('dialog', { name: /Choose Coordinate System/ })).toHaveCount(0);
    await expect(browser.getByTestId('scenario-notice')).toHaveCount(0);
    await expectScenarioSummary(browser, 'untitled-openscenario.json', untitled);
    await expectPickerRequests(ams, [{ accept, multiple: false, names: [] }]);
    await expectDownloads(ams, []);

    await openFileMenuAction(ams, 'newScenario');
    const dialog = page.getByTestId('new-scenario-dialog');
    await expect(dialog).toBeVisible();
    await dialog.getByTestId('new-scenario-cancel').click();
    await expect(dialog).toHaveCount(0);
    await expect(page.getByRole('dialog', { name: /Choose Coordinate System/ })).toHaveCount(0);
    await expect(browser.getByTestId('scenario-notice')).toHaveCount(0);
    await expectScenarioSummary(browser, 'untitled-openscenario.json', untitled);

    await openFileMenuAction(ams, 'newScenario');
    await expect(dialog).toBeVisible();
    await dialog.getByTestId('new-scenario-create').click();
    await expect(dialog).toHaveCount(0);
    await cancelProjection(page);
    await expect(browser.getByTestId('scenario-notice')).toHaveCount(0);
    await expectScenarioSummary(browser, 'untitled-openscenario.json', untitled);

    await ams.setNextPickerFiles([scenarioFile('cancelled-open-fixture.json', OPEN_SCENARIO)]);
    await openScenarioFromMenu(ams, { projection: 'cancel' });
    await expect(browser.getByTestId('scenario-notice')).toHaveCount(0);
    await expectScenarioSummary(browser, 'untitled-openscenario.json', untitled);
    await expectPickerRequests(ams, [
      { accept, multiple: false, names: [] },
      { accept, multiple: false, names: ['cancelled-open-fixture.json'] },
    ]);

    await ams.setNextPickerFiles([
      {
        name: 'unknown-scenario.json',
        mimeType: 'application/json',
        text: '{"scenario":{"nope":true}}',
      },
    ]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(
      browser.getByText('Failed to load unknown-scenario.json: not a recognized scenario file'),
    ).toBeVisible();
    await expectScenarioSummary(browser, 'untitled-openscenario.json', untitled);

    await ams.setNextPickerFiles([
      { name: 'bad-json.json', mimeType: 'application/json', text: '{' },
    ]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(browser.getByText(/^Failed to load bad-json\.json:/)).toBeVisible();
    await expectScenarioSummary(browser, 'untitled-openscenario.json', untitled);

    await createNewScenario(ams, 'openscenario');
    await expect(browser.getByText('Created empty scenario (openscenario)')).toBeVisible();
    await expectScenarioSummary(browser, 'untitled-openscenario.json', {
      dirty: true,
      counts: '0 0',
    });
    await ams.setNextPickerFiles([
      { name: 'bad-json.json', mimeType: 'application/json', text: '{' },
    ]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(browser.getByText(/^Failed to load bad-json\.json:/)).toBeVisible();
    await expectScenarioSummary(browser, 'untitled-openscenario.json', {
      dirty: true,
      counts: '0 0',
    });
    await expectPickerRequests(ams, [
      { accept, multiple: false, names: [] },
      { accept, multiple: false, names: ['cancelled-open-fixture.json'] },
      { accept, multiple: false, names: ['unknown-scenario.json'] },
      { accept, multiple: false, names: ['bad-json.json'] },
      { accept, multiple: false, names: ['bad-json.json'] },
    ]);
    await expectDownloads(ams, []);
  });

  test('renders inline properties, edits a field, and exports the change', async ({ ams }) => {
    const browser = await openScenarioBrowser(ams);

    await ams.setNextPickerFiles([scenarioFile('open-fixture.json', OPEN_SCENARIO)]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(browser.getByText('Loaded open-fixture.json')).toBeVisible();
    await expectScenarioSummary(browser, 'open-fixture.json', {
      dirty: false,
      counts: '2 1',
    });

    const properties = browser.getByTestId('scenario-properties');
    await expect(properties).toBeVisible();
    await expect(properties.getByTestId('scenario-properties-form')).toBeVisible();
    await properties.getByTestId('scenario-properties-expand-all').click();
    await expect(ams.page.getByTestId('scenario-document-dialog')).toHaveCount(0);
    await expect(browser.getByTestId('scenario-edit-document')).toHaveCount(0);
    await expect(properties.getByTestId('scenario-field-id')).toBeVisible();
    await expect(properties.getByTestId('scenario-input-id')).toHaveValue('open-fixture');
    await expect(properties.getByTestId('scenario-object-scenario')).toBeVisible();
    await expect(
      properties.getByTestId('scenario-object-scenario.autoCarInfo.start'),
    ).toBeVisible();
    await expect(
      properties.getByTestId('scenario-input-scenario.roadNetwork.logicFile.filepath'),
    ).toHaveValue('modules/map/data/scenario_e2e');
    await expect(
      properties.getByTestId('scenario-oneof-scenario.entities.scenarioObjects[0].entityObject'),
    ).toBeVisible();
    await expect(
      properties.getByTestId('scenario-input-scenario.entities.scenarioObjects[0].name'),
    ).toHaveValue('car_alpha');
    await expect(properties.getByTestId('scenario-validation')).toContainText(
      'No validation issues',
    );

    const startX = properties.getByTestId('scenario-input-scenario.autoCarInfo.start.x');
    await expect(startX).toHaveValue('0');
    await startX.fill('12.5');
    await expect(startX).toHaveValue('12.5');
    await expect(browser.getByTestId('scenario-summary')).toHaveAttribute('data-dirty', 'true');
    await expect(properties.getByTestId('scenario-validation')).toContainText(
      'No validation issues',
    );

    await exportScenarioFromMenu(ams);
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    const [download] = await expectDownloadTexts(ams.page, ['open-fixture.json']);
    const exported = record(JSON.parse(download!.text));
    const scenario = record(exported.scenario);
    expect(record(record(scenario.autoCarInfo).start)).toMatchObject({
      x: 12.5,
      y: 0,
      heading: 0,
    });
    await expectScenarioSummary(browser, 'open-fixture.json', {
      dirty: false,
      counts: '2 1',
    });
  });

  test('accepts negative numbers and applies raw JSON edits inline', async ({ ams }) => {
    const browser = await openScenarioBrowser(ams);

    await ams.setNextPickerFiles([scenarioFile('open-fixture.json', OPEN_SCENARIO)]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(browser.getByText('Loaded open-fixture.json')).toBeVisible();

    const properties = browser.getByTestId('scenario-properties');
    const startX = properties.getByTestId('scenario-input-scenario.autoCarInfo.start.x');
    await startX.fill('-5');
    await expect(startX).toHaveValue('-5');
    await startX.blur();
    await expect(properties.getByTestId('scenario-validation')).toContainText(
      'No validation issues',
    );

    await properties.getByRole('button', { name: 'JSON', exact: true }).click();
    const rawInput = properties.getByTestId('scenario-raw-input').locator('.cm-content');
    await expect(rawInput).toContainText(/"id": "open-fixture"/);
    await rawInput.press('Control+End');
    await expect(rawInput).toContainText(/"x": -5/);

    await rawInput.fill('{');
    await properties.getByTestId('scenario-raw-apply').click();
    await expect(properties.getByTestId('scenario-raw-error')).toBeVisible();

    const parsed = JSON.parse(JSON.stringify(OPEN_SCENARIO)) as {
      scenario: { autoCarInfo: { start: { x: number } } };
    };
    parsed.scenario.autoCarInfo.start.x = 33.5;
    await rawInput.fill(JSON.stringify(parsed, null, 2));
    await properties.getByTestId('scenario-raw-apply').click();
    await expect(properties.getByTestId('scenario-raw-error')).toHaveCount(0);
    await rawInput.press('Control+End');
    await expect(rawInput).toContainText(/"x": 33\.5/);
    await expect(properties.getByRole('button', { name: 'Apply', exact: true })).toBeDisabled();

    await properties.getByRole('button', { name: 'Form', exact: true }).click();
    await expect(startX).toHaveValue('33.5');

    await exportScenarioFromMenu(ams);
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    const [download] = await expectDownloadTexts(ams.page, ['open-fixture.json']);
    const exported = record(JSON.parse(download!.text));
    const scenario = record(exported.scenario);
    expect(record(record(scenario.autoCarInfo).start)).toMatchObject({ x: 33.5 });
  });

  test('edits scenario JSON in the full-window editor', async ({ ams }) => {
    const browser = await openScenarioBrowser(ams);
    await ams.setNextPickerFiles([scenarioFile('open-fixture.json', OPEN_SCENARIO)]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(browser.getByText('Loaded open-fixture.json')).toBeVisible();

    const properties = browser.getByTestId('scenario-properties');
    await properties.getByRole('button', { name: 'JSON', exact: true }).click();
    await properties.getByTestId('scenario-raw-expand').click();

    const fullscreen = ams.page.getByTestId('scenario-raw-fullscreen');
    await expect(fullscreen).toBeVisible();
    const fullInput = fullscreen
      .getByTestId('scenario-raw-fullscreen-input')
      .locator('.cm-content');
    await expect(fullInput).toBeFocused();
    await expect(fullInput).toContainText(/"id": "open-fixture"/);

    await fullInput.fill('{');
    await fullscreen.getByTestId('scenario-raw-fullscreen-apply').click();
    await expect(fullscreen.getByTestId('scenario-raw-fullscreen-error')).toBeVisible();
    await expect(fullscreen).toBeVisible();

    const parsed = JSON.parse(JSON.stringify(OPEN_SCENARIO)) as {
      scenario: { autoCarInfo: { start: { x: number } } };
    };
    parsed.scenario.autoCarInfo.start.x = 42;
    await fullInput.fill(JSON.stringify(parsed, null, 2));
    await fullscreen.getByTestId('scenario-raw-fullscreen-apply').click();
    await expect(fullscreen).toHaveCount(0);
    await expect(properties.getByRole('button', { name: 'Apply', exact: true })).toBeDisabled();

    await properties.getByRole('button', { name: 'Form', exact: true }).click();
    await expect(properties.getByTestId('scenario-input-scenario.autoCarInfo.start.x')).toHaveValue(
      '42',
    );

    await properties.getByRole('button', { name: 'JSON', exact: true }).click();
    await properties.getByTestId('scenario-raw-expand').click();
    await expect(fullscreen).toBeVisible();
    await ams.page.keyboard.press('Escape');
    await expect(fullscreen).toHaveCount(0);
  });

  test('adds a missing required section inline and clears validation diagnostics', async ({
    ams,
  }) => {
    const browser = await openScenarioBrowser(ams);
    await ams.setNextPickerFiles([
      scenarioFile('missing-road-network.json', MISSING_ROADNETWORK_SCENARIO),
    ]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(browser.getByText('Loaded missing-road-network.json')).toBeVisible();

    const properties = browser.getByTestId('scenario-properties');
    const validation = properties.getByTestId('scenario-validation');
    await expect(validation).toContainText('Validation (1)');
    await expect(validation).toContainText('missing-required');
    await expect(validation).toContainText('$.scenario.roadNetwork');
    await expect(properties.getByTestId('scenario-field-scenario.roadNetwork')).toHaveCount(0);

    await properties.getByTestId('scenario-add-field-scenario').selectOption('roadNetwork');
    await expect(properties.getByTestId('scenario-field-scenario.roadNetwork')).toBeVisible();
    await expect(validation).toContainText('Validation (0)');
    await expect(validation).toContainText('No validation issues');
  });

  test('loads a .xosc file, shows import diagnostics, and renders inline properties', async ({
    ams,
  }) => {
    const browser = await openScenarioBrowser(ams);
    await ams.setNextPickerFiles([
      {
        name: 'FollowLeadingVehicle.xosc',
        mimeType: 'application/xml',
        text: FOLLOW_LEADING_VEHICLE_XOSC,
      },
    ]);
    await openScenarioFromMenu(ams, { projection: 'choose' });

    await expect(
      browser.getByText(/^Loaded FollowLeadingVehicle\.xosc, [1-9]\d* diagnostics?$/),
    ).toBeVisible();
    await expectScenarioSummary(browser, 'FollowLeadingVehicle.xosc', {
      dirty: false,
      counts: '1 0',
    });
    await expect(browser.getByTestId('scenario-summary')).toContainText('xosc');
    await expect(browser.getByText('Obstacles (1)', { exact: true })).toBeVisible();
    await expect(browser.getByRole('button', { name: /^adversary · vehicle/ })).toBeVisible();
    await expect(browser.getByText(/^Import diagnostics \(\d+\)$/)).toBeVisible();
    const importDiagnostics = browser.getByTestId('scenario-diagnostics').first();
    await expect(importDiagnostics).toBeVisible();
    await expect(importDiagnostics.getByTestId('scenario-diagnostic-0')).toBeVisible();

    const properties = browser.getByTestId('scenario-properties');
    await expect(properties).toBeVisible();
    await expect(properties.getByTestId('scenario-input-id')).toHaveValue('FollowLeadingVehicle');
    await expect(
      properties.getByTestId('scenario-input-scenario.roadNetwork.logicFile.filepath'),
    ).toHaveValue('Town01');
    await expect(properties.getByTestId('scenario-object-scenario.storyboard')).toBeVisible();
    await expect(properties.getByTestId('scenario-validation')).toBeVisible();

    setNextExportName(ams.page, 'FollowLeadingVehicle');
    await exportScenarioFromMenu(ams);
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    const [download] = await expectDownloadTexts(ams.page, ['FollowLeadingVehicle.json']);
    const exported = record(JSON.parse(download!.text));
    expect(exported.id).toBe('FollowLeadingVehicle');
    expect(record(record(exported.scenario).roadNetwork).logicFile).toMatchObject({
      filepath: 'Town01',
    });
  });

  test('edits wrapper metadata inline and preserves authored logicFile and scenario name', async ({
    ams,
  }) => {
    const browser = await openScenarioBrowser(ams);
    await ams.setNextPickerFiles([
      scenarioFile('wrapper-metadata.json', WRAPPER_METADATA_SCENARIO),
    ]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(browser.getByText('Loaded wrapper-metadata.json')).toBeVisible();

    const properties = browser.getByTestId('scenario-properties');
    for (const field of [
      'id',
      'authorName',
      'createTime',
      'descriptionEn',
      'descriptionEnTokens',
      'mapId',
      'number',
      'tags',
      'time',
      'type',
    ]) {
      await expect(properties.getByTestId(`scenario-field-${field}`)).toBeVisible();
    }
    await expect(properties.getByTestId('scenario-input-id')).toHaveValue('wrapper-fixture');
    await expect(properties.getByTestId('scenario-input-authorName')).toHaveValue('fixture-author');
    await expect(properties.getByTestId('scenario-input-mapId')).toHaveValue('scenario-e2e-map');
    await expect(properties.getByTestId('scenario-input-descriptionEnTokens[0]')).toHaveValue(
      'wrapper-token',
    );
    await expect(properties.getByTestId('scenario-input-tags[0]')).toHaveValue('e2e');
    await expect(properties.getByTestId('scenario-input-time')).toHaveValue('2026-02-01T10:00:00Z');
    await expect(
      properties.getByTestId('scenario-input-scenario.roadNetwork.logicFile.filepath'),
    ).toHaveValue('modules/map/data/scenario_e2e');
    await expect(properties.getByTestId('scenario-input-scenario.name')).toHaveValue(
      'Authored Scenario Name',
    );

    await properties.getByTestId('scenario-input-id').fill('wrapper-edited');
    await properties.getByTestId('scenario-input-authorName').fill('Edited Author');
    await properties.getByTestId('scenario-input-mapId').fill('wrapper-map');
    await properties.getByTestId('scenario-input-time').fill('2026-03-02T00:00:00Z');
    await properties.getByTestId('scenario-input-descriptionEnTokens[0]').fill('edited-token');
    await properties.getByTestId('scenario-input-tags[0]').fill('edited-tag');
    await properties.getByTestId('scenario-input-number').fill('99');

    setNextExportName(ams.page, 'wrapper-renamed');
    await exportScenarioFromMenu(ams);
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    const [download] = await expectDownloadTexts(ams.page, ['wrapper-renamed.json']);
    const exported = record(JSON.parse(download!.text));
    expect(exported).toMatchObject({
      id: 'wrapper-edited',
      authorName: 'Edited Author',
      descriptionEnTokens: ['edited-token'],
      mapId: 'wrapper-map',
      number: 99,
      tags: ['edited-tag'],
      time: '2026-03-02T00:00:00Z',
      type: 'worldsim',
    });
    const scenario = record(exported.scenario);
    expect(scenario.name).toBe('Authored Scenario Name');
    expect(record(record(scenario.roadNetwork).logicFile).filepath).toBe(
      'modules/map/data/scenario_e2e',
    );
  });

  test('edits classic scenario fields inline and exports them', async ({ ams }) => {
    const browser = await openScenarioBrowser(ams);
    await ams.setNextPickerFiles([scenarioFile('classic-fixture.json', CLASSIC_SCENARIO)]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(browser.getByText('Loaded classic-fixture.json')).toBeVisible();
    await expectScenarioSummary(browser, 'classic-fixture.json', {
      dirty: false,
      counts: '1 0',
    });

    const properties = browser.getByTestId('scenario-properties');
    await expect(properties.getByTestId('scenario-input-id')).toHaveValue('classic-fixture');
    await expect(properties.getByTestId('scenario-input-scenario.mapDir')).toHaveValue(
      'modules/map/data/scenario_e2e',
    );
    await expect(properties.getByTestId('scenario-input-scenario.simulatorTime')).toHaveValue('45');
    await expect(properties.getByTestId('scenario-select-scenario.agent[0].type')).toHaveValue(
      'VEHICLE',
    );
    await expect(
      properties.getByTestId('scenario-input-scenario.agent[0].startDistance'),
    ).toHaveValue('1');
    await expect(properties.getByTestId('scenario-field-scenario.roadNetwork')).toHaveCount(0);

    await properties
      .getByTestId('scenario-input-scenario.mapDir')
      .fill('modules/map/data/classic_edited');
    await properties.getByTestId('scenario-input-scenario.simulatorTime').fill('60');
    await properties.getByTestId('scenario-select-scenario.agent[0].type').selectOption('BICYCLE');
    await properties.getByTestId('scenario-input-scenario.agent[0].startDistance').fill('2.5');
    await expect(properties.getByLabel('Duration (s)')).toHaveValue('60');

    setNextExportName(ams.page, 'classic-edited');
    await exportScenarioFromMenu(ams);
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    const [download] = await expectDownloadTexts(ams.page, ['classic-edited.json']);
    const exported = record(JSON.parse(download!.text));
    expect(exported.id).toBe('classic-fixture');
    expect(exported.mapId).toBe('scenario-e2e-map');
    const scenario = record(exported.scenario);
    expect(scenario.name).toBe('Classic Authored');
    expect(scenario.mapDir).toBe('modules/map/data/classic_edited');
    expect(scenario.simulatorTime).toBe(60);
    const agent = array(scenario.agent).map(record)[0]!;
    expect(agent.type).toBe('BICYCLE');
    expect(agent.startDistance).toBe(2.5);
    expect(agent.startVelocity).toBeUndefined();
    expect(record(agent.startPosition)).toMatchObject({ x: 2, y: 3, heading: 0, speed: 2 });
  });

  test('preserves authored classic mapDir and scenario name when exporting under a prompted name', async ({
    ams,
  }) => {
    const browser = await openScenarioBrowser(ams);
    await ams.setNextPickerFiles([scenarioFile('classic-fixture.json', CLASSIC_SCENARIO)]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(browser.getByText('Loaded classic-fixture.json')).toBeVisible();

    await expect(browser.getByTestId('scenario-input-scenario.mapDir')).toHaveValue(
      'modules/map/data/scenario_e2e',
    );

    setNextExportName(ams.page, 'classic-renamed');
    await exportScenarioFromMenu(ams);
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    const [download] = await expectDownloadTexts(ams.page, ['classic-renamed.json']);
    const exported = record(JSON.parse(download!.text));
    expect(exported.id).toBe('classic-fixture');
    expect(exported.mapId).toBe('scenario-e2e-map');
    const scenario = record(exported.scenario);
    expect(scenario.name).toBe('Classic Authored');
    expect(scenario.mapDir).toBe('modules/map/data/scenario_e2e');
  });

  test('undoes and redoes inline property edits in scene mode', async ({ ams }) => {
    const browser = await openScenarioBrowser(ams);
    await ams.setNextPickerFiles([scenarioFile('open-fixture.json', OPEN_SCENARIO)]);
    await openScenarioFromMenu(ams, { projection: 'choose' });
    await expect(browser.getByText('Loaded open-fixture.json')).toBeVisible();

    const idInput = browser.getByTestId('scenario-input-id');
    await expect(idInput).toHaveValue('open-fixture');
    await idInput.fill('undo-fixture');
    await expect(idInput).toHaveValue('undo-fixture');
    await expect(browser.getByTestId('scenario-summary')).toHaveAttribute('data-dirty', 'true');

    await idInput.blur();
    await ams.page.keyboard.press('Control+Z');
    await expect(idInput).toHaveValue('open-fixture');
    await expect(browser.getByTestId('scenario-summary')).toHaveAttribute('data-dirty', 'false');

    await ams.page.keyboard.press('Control+Shift+Z');
    await expect(idInput).toHaveValue('undo-fixture');
    await expect(browser.getByTestId('scenario-summary')).toHaveAttribute('data-dirty', 'true');

    await exportScenarioFromMenu(ams);
    await expect(browser.getByText(EXPORTED_SCENARIO_NOTICE)).toBeVisible();
    const [download] = await expectDownloadTexts(ams.page, ['open-fixture.json']);
    expect(record(JSON.parse(download!.text)).id).toBe('undo-fixture');
  });
});

async function openScenarioBrowser(ams: AmsE2EApp): Promise<Locator> {
  await switchAppMode(ams, 'scene');
  await expect(ams.page.locator(selectors.activity.button('scenarios'))).toBeVisible();
  await ams.openActivityPanel('scenarios');
  const browser = scenarioBrowser(ams.page);
  await expect(browser.getByTestId('scenario-reference-map')).toContainText('No reference map');
  await expectScenarioSummary(browser, 'untitled-openscenario.json', {
    dirty: false,
    counts: '0 0',
  });
  return browser;
}

async function openFileMenuAction(
  ams: AmsE2EApp,
  actionId: 'openScenario' | 'newScenario' | 'exportScenario',
): Promise<void> {
  await ams.openMenu('File');
  await ams.clickMenuItem(actionId);
}

async function createNewScenario(
  ams: AmsE2EApp,
  format: 'openscenario' | 'classic',
): Promise<void> {
  await openFileMenuAction(ams, 'newScenario');
  const dialog = ams.page.getByTestId('new-scenario-dialog');
  await expect(dialog).toBeVisible();
  await dialog.getByTestId(`new-scenario-format-${format}`).check();
  await dialog.getByTestId('new-scenario-create').click();
  await expect(dialog).toHaveCount(0);
}

async function openScenarioFromMenu(
  ams: AmsE2EApp,
  options: { projection: 'choose' | 'cancel' | 'none' },
): Promise<void> {
  await openFileMenuAction(ams, 'openScenario');
  if (options.projection === 'choose') await chooseDefaultProjection(ams.page);
  else if (options.projection === 'cancel') await cancelProjection(ams.page);
}

async function exportScenarioFromMenu(ams: AmsE2EApp): Promise<void> {
  await openFileMenuAction(ams, 'exportScenario');
}

async function switchAppMode(ams: AmsE2EApp, mode: 'drawing' | 'scene'): Promise<void> {
  const expected = mode === 'scene' ? 'Scene' : 'Drawing';
  await expect
    .poll(
      async () => {
        try {
          await ams.waitForWorkspaceReady();
          const button = ams.page.locator(selectors.mode.button(mode));
          if ((await button.getAttribute('aria-pressed')) !== 'true') {
            await button.click({ timeout: 5_000 });
          }
          return (await ams.statusField('app-mode').textContent())?.trim() ?? '';
        } catch {
          return '';
        }
      },
      { timeout: 20_000 },
    )
    .toBe(expected);
}

function scenarioBrowser(page: Page): Locator {
  return page.locator(selectors.workspace.panel('sidebar'));
}

function timelinePanel(page: Page): Locator {
  return page.locator(selectors.workspace.panel('timeline'));
}

async function chooseDefaultProjection(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Use this projection' }).click();
  await expect(dialog).toHaveCount(0);
}

async function cancelProjection(page: Page): Promise<void> {
  const dialog = page.getByRole('dialog', { name: /Choose Coordinate System/ });
  await expect(dialog).toBeVisible();
  await dialog.getByRole('button', { name: 'Cancel' }).click();
  await expect(dialog).toHaveCount(0);
}

async function installDownloadTextCapture(page: Page): Promise<void> {
  await page.evaluate(() => {
    type DownloadTextRecord = { filename: string; text: string };
    const target = window as typeof window & {
      __scenarioBrowserE2E?: { downloadTexts: DownloadTextRecord[]; installed: boolean };
    };
    if (target.__scenarioBrowserE2E?.installed) return;

    const state = { downloadTexts: [] as DownloadTextRecord[], installed: true };
    target.__scenarioBrowserE2E = state;

    const blobByUrl = new Map<string, Blob>();
    const originalCreateObjectURL = URL.createObjectURL.bind(URL);
    URL.createObjectURL = ((object: Blob | MediaSource) => {
      const url = originalCreateObjectURL(object);
      if (object instanceof Blob) blobByUrl.set(url, object);
      return url;
    }) as typeof URL.createObjectURL;

    type CreateElement = (
      this: Document,
      tagName: string,
      options?: ElementCreationOptions,
    ) => Element;
    const documentPrototype = Document.prototype as { createElement: CreateElement };
    const originalCreateElement = documentPrototype.createElement;
    documentPrototype.createElement = function createElement(
      this: Document,
      tagName: string,
      options?: ElementCreationOptions,
    ) {
      const element = originalCreateElement.call(this, tagName, options);
      if (element instanceof HTMLAnchorElement) {
        const originalClick = element.click.bind(element);
        element.click = () => {
          if (element.download) {
            const blob = blobByUrl.get(element.href);
            if (blob) {
              void blob.text().then((text) => {
                state.downloadTexts.push({ filename: element.download, text });
              });
            }
          }
          originalClick();
        };
      }
      return element;
    };
  });
}

async function assertViewMenuItem(
  page: Page,
  actionId: 'view:timeline' | 'view:scenarios',
  visible: boolean,
): Promise<void> {
  await page.locator(selectors.menu.root('View')).click();
  await expect(page.locator(selectors.menu.item('resetLayout'))).toBeVisible();
  const item = page.locator(selectors.menu.item(actionId));
  if (visible) await expect(item).toBeVisible();
  else await expect(item).toHaveCount(0);
  await page.locator(selectors.workspace.main).click({ position: { x: 5, y: 5 } });
  await expect(item).toHaveCount(0);
}

async function expectScenarioSummary(
  browser: Locator,
  filename: string,
  options: { dirty: boolean; counts: string },
): Promise<void> {
  const summary = browser.getByTestId('scenario-summary');
  await expect(summary).toBeVisible();
  await expect(summary).toHaveAttribute('data-dirty', String(options.dirty));
  await expect(browser.getByTestId('scenario-filename')).toHaveText(filename);
  const [obstacles, lights] = options.counts.split(' ');
  await expect(summary).toContainText(`Obstacles ${obstacles}`);
  await expect(summary).toContainText(`Traffic lights ${lights}`);
}

async function expectPickerRequests(
  ams: AmsE2EApp,
  requests: Array<{ accept: string; multiple: boolean; names: string[] }>,
): Promise<void> {
  await expect
    .poll(() => ams.readMockState().then((state) => state.pickerRequests))
    .toEqual(requests);
}

async function expectDownloads(ams: AmsE2EApp, filenames: string[]): Promise<void> {
  await expect
    .poll(async () => {
      try {
        const state = await ams.readMockState();
        return state.downloads.map((download) => ({
          filename: download.filename,
          type: download.type,
          hasBody: download.size > 0,
        }));
      } catch {
        return null;
      }
    })
    .toEqual(
      filenames.map((filename) => ({
        filename,
        type: 'application/json',
        hasBody: true,
      })),
    );
}

async function expectDownloadTexts(page: Page, filenames: string[]): Promise<DownloadTextRecord[]> {
  await expect
    .poll(() => readDownloadTexts(page).then((records) => records.map((r) => r.filename)))
    .toEqual(filenames);
  const records = await readDownloadTexts(page);
  for (const record of records) expect(record.text.trim().length).toBeGreaterThan(0);
  return records;
}

async function readDownloadTexts(page: Page): Promise<DownloadTextRecord[]> {
  return page.evaluate(() => {
    const target = window as typeof window & {
      __scenarioBrowserE2E?: { downloadTexts: DownloadTextRecord[] };
    };
    return [...(target.__scenarioBrowserE2E?.downloadTexts ?? [])];
  });
}

interface DownloadTextRecord {
  filename: string;
  text: string;
}

const dialogOptionsByPage = new WeakMap<Page, { promptName?: string | null }>();

function installScenarioDialogHandler(page: Page): void {
  const options: { promptName?: string | null } = {};
  dialogOptionsByPage.set(page, options);
  page.on('dialog', (dialog) => {
    if (dialog.type() === 'prompt') {
      const answer = options.promptName;
      delete options.promptName;
      if (answer === null) void dialog.dismiss();
      else void dialog.accept(answer ?? dialog.defaultValue());
      return;
    }
    void dialog.accept();
  });
}

function setNextExportName(page: Page, name: string | null): void {
  const options = dialogOptionsByPage.get(page);
  if (!options) throw new Error('scenario dialog handler is not installed');
  options.promptName = name;
}

function expectClassicExport(text: string): void {
  const json = record(JSON.parse(text));
  const scenario = record(json.scenario);
  expect(json.type).toBe('worldsim');
  expect(scenario.name).toBe('untitled-classic');
  expect(scenario.mapDir).toBe('modules/map/data/untitled-classic');
  expect(array(scenario.agent)).toHaveLength(0);
  expect(array(scenario.trafficLights)).toHaveLength(0);
  expect(scenario.simulatorTime).toBe(100);
}

function expectBlankOpenScenarioExport(text: string): void {
  const json = record(JSON.parse(text));
  const scenario = record(json.scenario);
  const roadNetwork = record(scenario.roadNetwork);
  const entities = record(scenario.entities);
  const storyboard = record(scenario.storyboard);
  const actions = record(record(storyboard.init).actions);
  const autoCarInfo = record(scenario.autoCarInfo);
  const stopGroups = array(record(storyboard.stopTrigger).conditionGroups).map(record);
  const firstCondition = record(array(stopGroups[0]!.conditions)[0]);
  const simulationTimeCondition = record(
    record(firstCondition.byValueCondition).simulationTimeCondition,
  );

  expect(json.id).toEqual(expect.any(String));
  expect(json.id).not.toBe('');
  expect(json.type).toBe('worldsim');
  expect(json.mapId).toBe('');
  expect(scenario.name).toBe('untitled-openscenario');
  expect(record(roadNetwork.logicFile).filepath).toBe('modules/map/data/untitled-openscenario');
  expect(array(roadNetwork.trafficLights)).toHaveLength(0);
  expect(array(entities.scenarioObjects)).toHaveLength(0);
  expect(array(actions.privates)).toHaveLength(0);
  expect(array(storyboard.stories)).toHaveLength(0);
  expect(simulationTimeCondition).toMatchObject({ rule: 'greaterOrEqual', value: 100 });
  expect(record(autoCarInfo.start)).toMatchObject({ x: 0, y: 0, heading: 0 });
  expect(record(autoCarInfo.end)).toMatchObject({ x: 0, y: 0 });
  expect(array(record(autoCarInfo.routingRequest).waypoint)).toHaveLength(0);
  expect(autoCarInfo.startVelocity).toBe(0);
}

function expectLoadedClassicExport(text: string): void {
  const json = record(JSON.parse(text));
  const scenario = record(json.scenario);
  const agents = array(scenario.agent).map(record);
  const agent = agents[0]!;
  const trackedPoint = array(agent.trackedPoint).map(record);

  expect(json.id).toBe('classic-fixture');
  expect(json.mapId).toBe('scenario-e2e-map');
  expect(scenario.name).toBe('Classic Authored');
  expect(scenario.mapDir).toBe('modules/map/data/scenario_e2e');
  expect(scenario.simulatorTime).toBe(45);
  expect(agent.id).toBe(202);
  expect(agent.type).toBe('VEHICLE');
  expect(agent.startVelocity).toBeUndefined();
  expect(agent.triggerType).toBe('TIME');
  expect(agent.startDistance).toBe(1);
  expect(record(agent.startPosition)).toMatchObject({ x: 2, y: 3, heading: 0, speed: 2 });
  expect(trackedPoint).toHaveLength(2);
  expect(trackedPoint[1]).toMatchObject({ x: 10, y: 3, speed: 2 });
}

function expectOpenScenarioExport(text: string): void {
  const json = record(JSON.parse(text));
  const scenario = record(json.scenario);
  const roadNetwork = record(scenario.roadNetwork);
  const entities = record(scenario.entities);
  const storyboard = record(scenario.storyboard);
  const init = record(storyboard.init);
  const actions = record(init.actions);
  const autoCarInfo = record(scenario.autoCarInfo);
  const objects = array(entities.scenarioObjects).map(record);
  const lights = array(roadNetwork.trafficLights).map(record);
  const privates = array(actions.privates).map(record);
  const stopGroups = array(record(storyboard.stopTrigger).conditionGroups).map(record);
  const firstCondition = record(array(stopGroups[0]!.conditions)[0]);
  const simulationTimeCondition = record(
    record(firstCondition.byValueCondition).simulationTimeCondition,
  );
  const carPrivateActions = array(privates[0]!.privateActions).map(record);
  const carSpeed = record(
    record(record(carPrivateActions[1]!.longitudinalAction).speedAction).speedActionTarget,
  );
  const trajectory = record(
    record(record(carPrivateActions[2]!.routingAction).followTrajectoryAction).trajectoryRef,
  );
  const vertices = array(record(record(record(trajectory.trajectory).shape).polyline).vertices);
  const firstLightState = record(array(lights[0]!.stateGroup)[0]);

  expect(json.id).toBe('open-fixture');
  expect(json.mapId).toBe('scenario-e2e-map');
  expect(record(roadNetwork.logicFile).filepath).toBe('modules/map/data/scenario_e2e');
  expect(objects.map((object) => object.name)).toEqual(['car_alpha', 'person_beta']);
  expect(lights.map((light) => light.id)).toEqual(['signal_main']);
  expect(record(autoCarInfo.start).x).toBe(0);
  expect(record(autoCarInfo.end).x).toBe(20);
  expect(simulationTimeCondition.value).toBe(30);
  expect(record(carSpeed.absoluteTargetSpeed).value).toBe(4);
  expect(vertices).toHaveLength(2);
  expect(record(record(vertices[1]!).position).worldPosition).toMatchObject({ x: 8, y: 1 });
  expect(lights[0]!.triggerValue).toBe(3);
  expect(firstLightState).toMatchObject({ color: 'GREEN', keepTime: 3 });
}

function record(value: unknown): Record<string, unknown> {
  expect(value).toEqual(expect.any(Object));
  expect(Array.isArray(value)).toBe(false);
  return value as Record<string, unknown>;
}

function array(value: unknown): unknown[] {
  expect(Array.isArray(value)).toBe(true);
  return value as unknown[];
}

function scenarioFile(name: string, json: unknown) {
  return { name, mimeType: 'application/json', text: JSON.stringify(json) };
}
