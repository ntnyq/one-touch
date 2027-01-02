import { createManager } from 'one-touch/manager'
import { definePlugin } from 'one-touch/plugin'
import {
  createEdgePan,
  createEdgeSwipe,
  createLongPressZoom,
  createLongPressPan,
  createMultiFingerTransform,
  createMultiFingerSwipe,
  createMultiFingerPan,
  createMultiTap,
  createDoubleTapPan,
  createPressRepeat,
  createCircle,
  createFlick,
  createPanHold,
  createTransform,
  createTwoFingerPan,
} from 'one-touch/recognizers'
import { expect, it } from 'vitest'
import { bindGesture } from '../src/index.ts'

const custom = definePlugin({
  name: 'zoom',
  events: [],
  setup() {
    return {
      blockNative: {
        pinchZoom: true,
      },
      onFrame: () => {},
    }
  },
})

it.each([
  [
    createEdgePan({
      edge: 'left',
    }),
    'pan-y pinch-zoom',
  ],
  [
    createEdgeSwipe({
      edge: 'top',
    }),
    'pan-x pinch-zoom',
  ],
  [createLongPressZoom(), 'pan-x pinch-zoom'],
  [createLongPressPan(), 'pinch-zoom'],
  [createDoubleTapPan(), 'pinch-zoom'],
  [createFlick(), 'pinch-zoom'],
  [createPanHold(), 'pinch-zoom'],
  [createCircle(), 'pinch-zoom'],
  [createMultiTap(), 'manipulation'],
  [createPressRepeat(), 'auto'],
  [
    createTransform({
      minPointers: 1,
      maxPointers: 1,
    }),
    'pinch-zoom',
  ],
  [createTwoFingerPan(), 'none'],
  [createMultiFingerTransform(), 'none'],
  [createMultiFingerPan(), 'none'],
  [createMultiFingerSwipe(), 'none'],
  [custom, 'pan-x pan-y'],
] as const)('computes restrictions for %s', (plugin, expected) => {
  const manager = createManager({
    plugins: [plugin],
  })
  const target = {
    style: {
      touchAction: '',
    },
    addEventListener: () => {},
    removeEventListener: () => {},
  }
  const stop = bindGesture(target, manager, {
    touchAction: 'compute',
  })

  expect(target.style.touchAction).toBe(expected)
  stop()
  expect(target.style.touchAction).toBe('')
  manager.destroy()
})
