import { expect, it } from 'vitest'
import { compareDevices } from './device.ts'

function runs(patch: object = {}) {
  return [30, 10, 20]
    .map(callbackP95Ms =>
      JSON.stringify({
        platform: 'ios',
        model: 'test',
        system: 'test',
        version: 'test',
        SDKVersion: 'test',
        pixelRatio: 3,
        start: 1,
        end: 1,
        move: 500,
        tap: 0,
        hold: 0,
        cancel: 0,
        hide: 0,
        maxScroll: 0,
        updates: 500,
        completed: 500,
        elapsedMs: 10000,
        feedMs: 12,
        updatesPerSecond: 50,
        callbackP95Ms,
        ...patch,
      }),
    )
    .join('\n')
}

it.each(['ios', 'android'])(
  'compares three runs on the same %s device',
  platform => {
    expect(
      compareDevices(
        runs({
          platform,
        }),
        runs({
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
  expect(() => compareDevices(runs(), runs(patch))).toThrow(/\S/)
})
