import type { GestureFrame } from 'one-touch/core'
import { createRaceRule } from 'one-touch/manager'
import { usePluginGesture as useReact } from 'one-touch/react'
import { createTap } from 'one-touch/recognizers'
import { usePluginGesture as useVue } from 'one-touch/vue'

const plugins = [createTap()] as const

export function useTapOnly() {
  useReact({
    plugins,
    onTap(event) {
      const frame: GestureFrame = event

      // @ts-expect-error Tap has no pinch scale.
      const key: keyof typeof event = 'scale'

      return [frame, key]
    },
  })
  useVue({
    plugins,
    onTap(event) {
      const frame: GestureFrame = event

      // @ts-expect-error Tap has no pinch scale.
      const key: keyof typeof event = 'scale'

      return [frame, key]
    },
  })
  useReact({
    plugins,
    // @ts-expect-error No pinch recognizer.
    onPinch: () => {},
  })
  useVue({
    plugins,
    // @ts-expect-error No pinch recognizer.
    onPinch: () => {},
  })
  useReact({
    plugins,
    // @ts-expect-error No pan in this tuple.
    rules: [createRaceRule('tap', 'pan')],
  })
  useVue({
    plugins,
    // @ts-expect-error No pan in this tuple.
    rules: [createRaceRule('tap', 'pan')],
  })
}
