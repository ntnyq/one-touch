import { createPlaywrightDriver } from '@one-touch/test-utils/playwright'
import type {
  PlaywrightDriver as Driver,
  PlaywrightDriverOptions,
} from '@one-touch/test-utils/playwright'
import { test as base } from '@playwright/test'
import type { Locator } from '@playwright/test'

type Mode = NonNullable<PlaywrightDriverOptions['mode']>

export const test = base.extend<{
  mode: Mode
  drive: (locator: Locator) => Promise<Driver>
}>({
  mode: [
    'synthetic',
    {
      option: true,
    },
  ],
  async drive({ mode }, use) {
    const drivers: Driver[] = []

    try {
      await use(async locator => {
        const driver = await createPlaywrightDriver(locator, {
          mode,
        })

        drivers.push(driver)

        return driver
      })
    } finally {
      for (const driver of drivers) {
        await driver.destroy()
      }
    }
  },
})
export { expect } from '@playwright/test'
