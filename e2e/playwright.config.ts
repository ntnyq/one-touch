import type { PlaywrightDriverOptions } from '@one-touch/test-utils/playwright'
import { defineConfig } from '@playwright/test'

type Mode = NonNullable<PlaywrightDriverOptions['mode']>

export default defineConfig<{ mode: Mode }>({
  outputDir: '../.artifacts/playwright',
  projects: [
    ...(['chromium', 'firefox', 'webkit'] as const).map(browserName => ({
      name: `${browserName}-synthetic`,
      testIgnore: '**/cdp.spec.ts',
      use: {
        browserName,
        mode: 'synthetic' as const,
      },
    })),
    {
      name: 'chromium-cdp',
      use: {
        browserName: 'chromium',
        mode: 'cdp',
      },
    },
  ],
  testDir: '.',
  use: {
    hasTouch: true,
    trace: 'retain-on-failure',
    viewport: {
      height: 760,
      width: 390,
    },
  },
  webServer: {
    command: 'node e2e/server.ts',
    cwd: '..',
    stdout: 'pipe',
    wait: {
      stdout: /Serving (?<PLAYWRIGHT_TEST_BASE_URL>http:\/\/127\.0\.0\.1:\d+)/,
    },
  },
  workers: 2,
})
