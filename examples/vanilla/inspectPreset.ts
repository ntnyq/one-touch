import { createGesture } from 'one-touch'
import type { GestureFrame } from 'one-touch/core'
import type {
  GestureClock,
  GestureTrace,
  CompositionRule,
} from 'one-touch/manager'
import { definePlugin } from 'one-touch/plugin'
import type { BuiltinOptions } from 'one-touch/plugin'
import { createDefaultPlugins } from 'one-touch/recognizers'

declare module 'one-touch/plugin' {
  interface GestureEventMap<TRaw = unknown> {
    travel: { frame: GestureFrame<TRaw>; distance: number }
  }
}

function createTravelRecognizer(limit: number, axis: 'x' | 'y') {
  return definePlugin({
    name: 'travel',
    events: ['travel'],
    setup({ emit, fail }) {
      let start = 0
      let done = false

      return {
        onFrame(frame) {
          if (frame.isFirst) {
            start = frame.center[axis]
            done = false
          }

          if (done) {
            return
          }

          if (frame.points.length !== 1 || frame.isHandoff === true) {
            done = true
            fail('Travel interrupted')

            return
          }

          const distance = frame.center[axis] - start

          if (frame.type === 'move' && Math.abs(distance) >= limit) {
            done = true
            emit('travel', {
              frame,
              distance,
            })
          }
        },
      }
    },
  })
}

export const pluginNames = [
  ...createDefaultPlugins().map(p => p.name),
  'travel',
] as const
export const modes = ['simultaneous', 'race', 'exclusive', 'sequence'] as const
type Name = (typeof pluginNames)[number]
export interface Policy {
  disabled: Name[]
  mode: CompositionRule['mode']
  first: Name
  second: Name
  axis: 'x' | 'y'
  distance: number
}
export function createDefaultPolicy(): Policy {
  return {
    disabled: ['travel'],
    mode: 'simultaneous',
    first: 'pan',
    second: 'swipe',
    axis: 'x',
    distance: 40,
  }
}

export function createInspectorGesture(
  options: {
    clock?: GestureClock
    onInput?: (frame: GestureFrame) => void
    trace: (entry: GestureTrace) => void
  },
  settings: Partial<BuiltinOptions>,
  policy: Policy,
  payloads?: unknown[],
) {
  const { mode, first, second, disabled, distance, axis } = policy
  const plugin = createTravelRecognizer(distance, axis)
  const gesture = createGesture({
    ...options,
    ...settings,
    plugins: [plugin],
    rules: [
      {
        mode,
        names: [first, second],
      },
    ],
  })

  for (const name of disabled) {
    gesture.disable(name)
  }

  // Timer-based recognizers need subscribers even when the live view skips payload storage.

  for (const entry of [...createDefaultPlugins(), plugin]) {
    for (const name of entry.events) {
      gesture.subscribe(name, event =>
        payloads?.push({
          ...event,
        }),
      )
    }
  }

  return gesture
}
