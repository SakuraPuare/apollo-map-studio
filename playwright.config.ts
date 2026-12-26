import { defineConfig, devices } from '@playwright/test';

const isCI = Boolean(process.env.CI);
const externalBaseURL = process.env.PLAYWRIGHT_BASE_URL?.trim() || undefined;
const port = Number(
  process.env.PLAYWRIGHT_PREVIEW_PORT ??
    process.env.PLAYWRIGHT_DEV_SERVER_PORT ??
    process.env.E2E_PORT ??
    4173,
);
const baseURL = externalBaseURL ?? `http://127.0.0.1:${port}`;
const chromiumExecutablePath = process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH;
const extraChromiumArgs =
  process.env.PLAYWRIGHT_CHROMIUM_ARGS?.trim().split(/\s+/).filter(Boolean) ?? [];

export default defineConfig({
  testDir: './tests/e2e',
  testMatch: '**/*.spec.ts',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  reporter: isCI
    ? [['github'], ['list'], ['html', { outputFolder: '.tmp/playwright-report', open: 'never' }]]
    : [['list'], ['html', { outputFolder: '.tmp/playwright-report', open: 'never' }]],
  outputDir: '.tmp/playwright-results',
  use: {
    baseURL,
    locale: 'en-US',
    // Long corpus sweeps (380 scenarios in one test) must not record trace/video
    // for the entire test; screenshots on failure + error-context are kept.
    trace: process.env.E2E_RECORD === '1' ? 'retain-on-failure' : 'off',
    screenshot: 'only-on-failure',
    video: process.env.E2E_RECORD === '1' ? 'retain-on-failure' : 'off',
    actionTimeout: 30_000,
    navigationTimeout: 60_000,
  },
  webServer: externalBaseURL
    ? undefined
    : {
        command: `pnpm build:web && pnpm exec vite preview --host 127.0.0.1 --port ${port} --strictPort`,
        url: baseURL,
        reuseExistingServer: false,
        timeout: 120_000,
        stdout: 'pipe',
        stderr: 'pipe',
      },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: { width: 1280, height: 800 },
        launchOptions: {
          executablePath: chromiumExecutablePath,
          args: [
            '--headless=new',
            '--disable-dev-shm-usage',
            '--enable-webgl',
            '--use-gl=swiftshader',
            ...extraChromiumArgs,
          ],
        },
      },
    },
  ],
});
