import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { expect, it, vi } from 'vitest'

const point = (identifier: number, clientX: number, clientY: number) => ({
  identifier,
  clientX,
  clientY,
})

it('composes reordered fingers, partial lifts and cancellation in WXS', () => {
  const module = {
    exports: {
      transform(_event: unknown, _owner: unknown) {},
    },
  }

  runInNewContext(
    readFileSync(new URL('../transform.wxs', import.meta.url), 'utf8'),
    {
      module,
    },
  )
  const state = {}
  const instance = {
    getState: () => state,
    getDataset() {
      return {
        id: 'a',
      }
    },
    setStyle: vi.fn<(...args: unknown[]) => void>(),
  }
  const callMethod = vi.fn<(...args: unknown[]) => void>()
  const send = (type: string, ...touches: ReturnType<typeof point>[]) =>
    module.exports.transform(
      {
        type,
        touches,
        instance,
      },
      {
        callMethod,
      },
    )

  send('touchstart', point(0, 0, 0), point(1, 10, 0))
  send('touchmove', point(1, 0, 20), point(0, 0, 0))
  send('touchend', point(1, 0, 20))
  send('touchmove', point(1, 10, 20))
  expect(callMethod).not.toHaveBeenCalled()
  send('touchend')
  const view = {
    x: 5,
    y: 10,
    rotation: 90,
    scale: 2,
    id: 'a',
  }

  expect(callMethod).toHaveBeenCalledWith('commitTransform', {
    ...view,
    cancelled: false,
  })
  send('touchstart', point(2, 0, 0))
  send('touchmove', point(2, 80, 0))
  send('touchcancel')
  expect(callMethod).toHaveBeenLastCalledWith('commitTransform', {
    ...view,
    cancelled: true,
  })
  send('touchstart', point(3, 0, 0))
  module.exports.transform(
    {
      type: 'touchend',
      touches: [],
      changedTouches: [point(3, 60, 0)],
      instance,
    },
    {
      callMethod,
    },
  )
  expect(callMethod).toHaveBeenLastCalledWith('commitTransform', {
    ...view,
    x: 65,
    cancelled: false,
  })
})

it('keeps a focal point, constrains scale and translation and accepts external revisions', () => {
  const module = {
    exports: {
      transform(_e: unknown, _owner: unknown) {},
    },
  }

  runInNewContext(
    readFileSync(new URL('../transform.wxs', import.meta.url), 'utf8'),
    {
      module,
    },
  )
  const data = {
    id: 'photo',
    originX: 100,
    originY: 100,
    minY: -6,
    maxY: 8,
    minScale: 0.5,
    minX: -45,
    maxX: 40,
    maxScale: 2,
    revision: 1,
    x: 0,
  }
  const state = {}
  const callMethod = vi.fn<(...args: unknown[]) => void>()
  const instance = {
    getState: () => state,
    getDataset: () => data,
    setStyle: vi.fn<() => void>(),
  }

  function send(type: string, ...touches: ReturnType<typeof point>[]) {
    module.exports.transform(
      {
        type,
        touches,
        instance,
      },
      {
        callMethod,
      },
    )
  }

  send('touchstart', point(0, 110, 100), point(1, 130, 100))
  const otherState = {}
  const other = {
    ...instance,
    getState: () => otherState,
    getDataset() {
      return {
        id: 'other',
        x: 82,
      }
    },
  }

  module.exports.transform(
    {
      type: 'touchstart',
      touches: [point(4, 0, 0)],
      instance: other,
    },
    {
      callMethod,
    },
  )
  module.exports.transform(
    {
      type: 'touchend',
      touches: [],
      instance: other,
    },
    {
      callMethod,
    },
  )
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    id: 'other',
    x: 82,
  })
  send('touchmove', point(0, 90, 100), point(1, 150, 100))
  send('touchend')
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    x: -20,
    scale: 2,
  })
  data.x = 12
  data.revision++
  send('touchstart', point(0, 0, 0))
  send('touchmove', point(0, 100, 0))
  send('touchend')
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    x: 40,
    scale: 1,
  })
  send('touchstart', point(0, 0, 0))
  send('touchstart', point(0, 0, 0), point(1, 0, 1), point(2, 0, 2))
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    x: 40,
    cancelled: true,
  })

  send('touchstart', point(1, 0, 0))
  send('touchmove', point(1, 0, 200))
  expect(instance.setStyle).toHaveBeenLastCalledWith({
    transform: 'translate(40px,8px) rotate(0deg) scale(1)',
  })
  data.revision++
  data.x = 0
  send('touchend')
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    cancelled: true,
  })
  send('touchstart', point(1, 110, 100), point(2, 130, 100))
  send('touchmove', point(1, 100, 98), point(2, 100, 102))
  send('touchend')
  expect(callMethod.mock.lastCall?.[1]).toMatchObject({
    rotation: 90,
    scale: 0.5,
    y: -6,
  })
})
