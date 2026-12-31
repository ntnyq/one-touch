---
name: one-touch
description: Integrate, configure, test and debug gestures in TypeScript projects using one-touch or @one-touch packages. Use for DOM, React, Vue, mini programs, mini games, Taro, uni-app, gesture conflicts, canvas transforms and custom recognizers.
---

# OneTouch

Inspect the app's dependencies, installed exports and declarations first. Keep its package manager and import style. For a new integration install `one-touch` (e.g. `pnpm add one-touch`). Use matching versions across the family. The examples use ESM and public package imports.

## Choose the session and input

- Use `createGesture` from `one-touch` for standard gestures. With standalone packages use `createBasicGesture` from `@one-touch/recognizers`. For frames only, use `import { createSession, type CoreGestureOptions } from 'one-touch/core'`. The old core name `createGesture` remains available. For an explicit plugin set use `createManager` from `one-touch/manager`.
- Keep one instance and one input source per surface. Bind after mount. In React or Vue let `useGesture` own the preset or pass an explicit plugin tuple to `usePluginGesture`. Forward original component events including cancellation when the host supplies touch lists.
- Call `gesture.cancel()` on interruption or page hide. Use `reset()` for silent cleanup with subscriptions retained. For permanent disposal detach listeners before `destroy()` on manually owned instances. Dispose animation frames and independent listeners too.

For a browser element, return the cleanup function to the caller.

```ts
import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'

export function mountTap(element: HTMLElement, onTap: () => void) {
  const gesture = createGesture({ onTap })
  const unbind = bindGesture(element, gesture)
  return () => {
    try {
      unbind()
    } finally {
      gesture.destroy()
    }
  }
}
```

## Select the relevant files

Resolve links relative to this installed skill. Read only the matching guides and examples. Copy the selected example into the application's source or tests so its imports resolve from that project. The standalone examples do not import one another.

| Task                                          | Guide                                                  | Example                                                                               |
| --------------------------------------------- | ------------------------------------------------------ | ------------------------------------------------------------------------------------- |
| Browser, pen, trackpad or manual input        | [Platforms](references/platforms.md)                   | [Horizontal drag](examples/dom.ts)                                                    |
| Component touch events or global game input   | [Platforms](references/platforms.md)                   | [Mini program](examples/miniprogram.ts), [Mini game](examples/minigame.ts)            |
| React DOM or Taro React                       | [React](references/react.md)                           | [React component](examples/react.tsx)                                                 |
| Vue, Taro Vue or uni-app                      | [Vue](references/vue.md)                               | [Vue component](examples/vue.vue)                                                     |
| Callbacks, timing, thresholds or live updates | [Gestures](references/gestures.md)                     | [Carousel](examples/carousel.ts), [Swipe to reveal delete](examples/swipeToDelete.ts) |
| Priority, sequencing or nested scrolling      | [Composition](references/composition.md)               | [Edge priority](examples/customRecognizer.ts)                                         |
| Plugin state, types or timers                 | [Custom recognizers](references/custom-recognizers.md) | [Edge recognizer](examples/customRecognizer.ts)                                       |
| Image zoom, canvas or WebGL                   | [Transforms](references/transform.md)                  | [Image preview](examples/imagePreview.ts)                                             |
| Inertia, snapping or overscroll               | [Physics](references/physics.md)                       | [Viewport setup](examples/imagePreview.ts)                                            |
| Timing, replay or browser tests               | [Testing](references/testing.md)                       | [Vitest regression](examples/gesture.test.ts)                                         |
| Unexpected behavior                           | [Troubleshooting](references/troubleshooting.md)       | [Cancellation check](examples/gesture.test.ts)                                        |

## Verify the change

Type-check the adapted code against the installed version. Exercise the successful interaction and its interruption. Check callback order, coordinates and final rendered state. Repeat after remount to detect stale listeners or timers. For browser scrolling or mini program propagation, verify on the target host.

Check `isHandoff` on the first frame before accepting edge navigation. Render a drag from the committed offset plus `movement` and commit on release. Include final coordinates in `changedPoints` and apply the final transform matrix on release.

For reversible scroll handoff, see [composition](references/composition.md). For WXS bounds and native UTS options, see [platforms](references/platforms.md). Use [testing](references/testing.md) to compare recognizer policies and generate a regression.
