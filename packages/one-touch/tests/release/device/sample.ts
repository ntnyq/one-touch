export function createDeviceSample(patch: object = {}) {
  return {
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
    ...patch,
  }
}
