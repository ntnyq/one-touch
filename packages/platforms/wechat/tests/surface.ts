import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { vi } from 'vitest'
import { createMotionComponent } from '../src/components/motion.ts'
import type {
  Decision,
  Engine,
  Handoff,
  Worklet,
  Motion,
  Surface,
  Touch,
  View,
  Swipe,
} from '../src/types.ts'

export const engine: {
  exports: Engine & Record<Motion, (event: unknown, owner: unknown) => void>
} = {
  exports: {
    sample: plan => plan.from,
    advance: () => undefined,
    transform() {},
    pan() {},
    pinch() {},
    rotate() {},
    swipe() {},
  },
}

runInNewContext(
  readFileSync(
    new URL('../../miniprogram/transform.wxs', import.meta.url),
    'utf8',
  ),
  {
    module: engine,
    getDate: () => new Date(),
  },
)

export function point(clientX: number, clientY = 0, identifier = 1) {
  return {
    identifier,
    clientX,
    clientY,
  }
}

export function mount(
  gesture: Motion,
  mode: 'js' | 'wxs' | 'auto' | 'worklet',
  renderer = 'webview',
  options?:
    | true
    | {
        api: Partial<Worklet>
        style: NonNullable<Surface['applyAnimatedStyle']>
        clear: NonNullable<Surface['clearAnimatedStyle']>
      },
) {
  const skyline = options === true ? undefined : options
  const component = createMotionComponent(
    options === true,
    engine.exports,
    skyline?.api,
  )
  const data: Surface['data'] & { moveInterval: number; maxX?: number } = {
    ...component.data,
    gesture,
    renderMode: mode,
    emitMove: true,
    moveInterval: 50,
  }
  const events = vi.fn<(name: string, detail: object) => void>()
  const host = {
    ...(skyline
      ? {
          applyAnimatedStyle: skyline.style,
          clearAnimatedStyle: skyline.clear,
        }
      : {}),
    renderer,
    data,
    triggerEvent: events,
    setData(patch: Partial<Surface['data']>, done?: () => void) {
      Object.assign(data, patch)
      done?.()
    },
  }
  const { methods, lifetimes, observers } = component

  lifetimes.attached.call(host)
  lifetimes.ready.call(host)
  const state = {}
  const instance = {
    getDataset() {
      return {
        ...data,
        ...(data.preview ?? data.view),
        native: true,
        disabled: data.disabled === true || data.paused === true,
        id: data.revision,
      }
    },
    getState: () => state,
    setStyle: vi.fn<() => void>(),
  }
  const owner = {
    requestAnimationFrame(tick: () => void) {
      setTimeout(tick, 16)
    },
    callMethod(
      ...args:
        | [
            name: 'previewTransform' | 'commitTransform',
            result: View & { id: number; cancelled: boolean },
          ]
        | [name: 'releaseTransform', result: { id: number; view: View }]
        | [name: 'settleTransform', result: { id: number; view: View }]
        | [name: 'syncMotion', result: Parameters<typeof methods.syncMotion>[0]]
        | [name: 'reportDecision', result: { id: number; decision: Decision }]
        | [name: 'forwardHandoff', result: { id: number; handoff: Handoff }]
        | [name: 'commitSwipe', result: { id: number; swipe: Swipe }]
    ) {
      const [name, result] = args

      if (name === 'syncMotion') {
        methods.syncMotion.call(host, result)
      } else if (name === 'reportDecision') {
        methods.reportDecision.call(host, result)
      } else if (name === 'forwardHandoff') {
        methods.forwardHandoff.call(host, result)
      } else if (name === 'commitSwipe') {
        methods.commitSwipe.call(host, result)
      } else if (name === 'releaseTransform' || name === 'settleTransform') {
        methods[name].call(host, result)
      } else {
        methods[name].call(host, result)
      }
    },
  }

  function send(
    type: string,
    timeStamp: number,
    touches: ReturnType<typeof point>[],
    changedTouches = touches,
  ) {
    const event: Touch = {
      type,
      timeStamp,
      touches,
      changedTouches,
    }

    if (data.useJs) {
      methods.handleTouch.call(host, event)
    } else {
      engine.exports[gesture](
        {
          ...event,
          instance,
        },
        owner,
      )
    }
  }

  return {
    send,
    host,
    methods,
    replay: (frames: readonly Touch[]) => methods.replayPan.call(host, frames),
    data,
    events,
    instance,
    hide: () => component.pageLifetimes.hide.call(host),
    show: () => component.pageLifetimes.show.call(host),
    resize: () => component.pageLifetimes.resize.call(host),
    detach: () => lifetimes.detached.call(host),
    refresh: () => Object.values(observers)[0]?.call(host),
  }
}
