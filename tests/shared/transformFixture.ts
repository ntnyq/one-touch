import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { vi } from 'vitest'
import type { createTouchPoint } from './touch.ts'

export function createTransformFixture(
  data: Record<string, unknown>,
  onCommit?: (
    method: string,
    transform: { x: number; y: number; scale: number; rotation: number },
  ) => void,
) {
  const module = {
    exports: {
      transform(_event: unknown, _owner: unknown) {},
    },
  }

  runInNewContext(
    readFileSync(
      new URL(
        '../../packages/platforms/miniprogram/transform.wxs',
        import.meta.url,
      ),
      'utf8',
    ),
    {
      module,
    },
  )
  const state = {}
  const callMethod = vi.fn<NonNullable<typeof onCommit>>(onCommit)
  const instance = {
    getState: () => state,
    getDataset: () => data,
    setStyle: vi.fn<() => void>(),
  }

  function dispatchTransform(event: {
    type: string
    timeStamp?: number
    instance: typeof instance
    touches: ReturnType<typeof createTouchPoint>[]
    changedTouches?: ReturnType<typeof createTouchPoint>[]
  }) {
    module.exports.transform(event, {
      callMethod,
    })
  }

  function sendTransformEvent(
    type: string,
    ...touches: ReturnType<typeof createTouchPoint>[]
  ) {
    dispatchTransform({
      type,
      touches,
      instance,
    })
  }

  return {
    instance,
    callMethod,
    sendTransformEvent,
    dispatchTransform,
  }
}
