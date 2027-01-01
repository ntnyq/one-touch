import { expect, it } from 'vitest'
import { compareDeviceLogs } from './device.ts'
import { createDeviceSample } from './sample.ts'

function createDeviceLog(patch: object = {}) {
  return [30, 10, 20]
    .map(callbackP95Ms =>
      JSON.stringify(
        createDeviceSample({
          callbackP95Ms,
          ...patch,
        }),
      ),
    )
    .join('\n')
}

it.each(['ios', 'android'])(
  'compares three runs on the same %s device',
  platform => {
    expect(
      compareDeviceLogs(
        createDeviceLog({
          platform,
        }),
        createDeviceLog({
          platform,
          callbackP95Ms: 18,
        }),
      ).results,
    ).toContainEqual({
      metric: 'callbackP95Ms',
      baseline: 20,
      candidate: 18,
      delta: -2,
    })
  },
)
it.each([
  {
    platform: 'devtools',
  },
  {
    platform: 'android',
  },
  {
    SDKVersion: 'other',
  },
  {
    completed: 499,
  },
  {
    elapsedMs: 8000,
  },
  {
    maxScroll: 2,
  },
  {
    cancel: 1,
  },
  {
    hide: 1,
  },
  {
    callbackP95Ms: null,
  },
])('rejects incompatible or interrupted samples %o', patch => {
  expect(() =>
    compareDeviceLogs(createDeviceLog(), createDeviceLog(patch)),
  ).toThrow(/\S/)
})
