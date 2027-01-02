---
name: one-touch
description: Integrate, configure, test and debug gestures in TypeScript projects using one-touch or @one-touch packages. Use for DOM, Angular, React, React Native, SolidJS, Svelte, Vue, mini programs, mini games, Taro, uni-app, gesture conflicts, canvas transforms and custom recognizers.
---

# OneTouch

Inspect the app's dependencies, installed exports and declarations first. Keep its package manager and import style. For a new integration install `one-touch` (e.g. `pnpm add one-touch`). Use matching versions across the family. The examples use ESM and public package imports.

## Choose the session and input

- Use `createGesture` from `one-touch` for standard gestures. With standalone packages use `createBasicGesture` from `@one-touch/recognizers`. For frames only, use `import { createSession, type CoreGestureOptions } from 'one-touch/core'`. For an explicit plugin set use `createManager` from `one-touch/manager`.
- With an explicit `createTap()` registration, set matching limits in `options.tap.doubleTap`. Built-in presets keep the top-level `doubleTap` shortcut. Both accept `updateOptions({ tap: { doubleTap: { distance: 16 } } })` to change the distance while preserving the interval.
- Declare recognizers and observers with `definePlugin` from `one-touch/plugin`. Use an event dictionary for local payloads, an array for registered names or `events: []` for observers.
- For a runtime subset use `createGesture({ only: ['tap', 'pan'] })` or pass the same option to a preset framework binding. Keep `tap` for single and double taps. Use a literal tuple, omit settings for excluded recognizers and append plugins in dependency order. Reordering the selection preserves the session. For smaller bundles explicitly import the factories with `createManager` or the plugin binding.
- For explicit registrations, pass overrides in `options[name]`. Keep `plugins`, `rules`, callbacks, clocks and tracing at the top level. Call `updateOptions({ pan: { threshold: 8 } })` with the settings map directly when `pan` is installed. The default preset takes built-in settings such as `pan` at the top level. Only additional plugins belong in `options`, for example `{ plugins: [edge], pan: { threshold: 8 }, options: { edge: { width: 32 } } }`.
- Keep one instance and one input source per surface. Bind after mount. In React DOM or Vue let `useGesture` own the preset or pass an explicit plugin tuple to `usePluginGesture`. In Vue, bind a template ref with `useGesture({ target: surface })` or `usePluginGesture({ plugins, target: surface })`. Forward original component events including cancellation when the host supplies touch lists.
- In Angular 20–22 import the standalone `OneTouchDirective` from `one-touch/angular` for `<button [oneTouch]="options" (oneTouchTap)="handleTap($event)">`. Use `#surface="oneTouch"` for `surface.binding.gesture`. For host bindings call `injectGesture` or `injectPluginGesture` from `one-touch/angular` in a component or directive field initializer. Pass a factory to track signals. The host binds after browser rendering and detaches on destruction.
- In SolidJS call `createGesture` or `createPluginGesture` from `one-touch/solid` inside an owner, pass a reactive accessor and bind the returned `ref`. In Svelte use `use:gesture={options}` or `use:pluginGesture={options}` from `one-touch/svelte`. Both adapters clean up on unmount.
- For keyboard alternatives on a named, focusable control, use `bindKeyboard` from `one-touch/dom`. Return true only for handled keys, announce results and detach on unmount. Keep native button activation.
- Use `createKeyboardDrag`, `createKeyboardResize` or `createKeyboardSort` from `one-touch/accessibility` for keyboard previews. Forward the repeat flag, commit only on `phase === 'commit'`, and call `cancel()` on blur. Connect `createFocusManager` and `createAnnouncer` to host focus and live regions. Read the current preference with `createReducedMotion` and apply final values directly at zero duration.
- For host-driven edge scrolling use `createAutoScroll` from `one-touch/interactions`. Apply the returned delta once per frame using the viewport, pointer and elapsed frame milliseconds. Stop scheduling on release. Use `createLasso`, `createGroupTransform` and `createReorder` with original layout rectangles.
- For resizing and drop targets use `createResize` and `createDropzone` from `one-touch/interactions`. Pass the original rectangle and cumulative movement to the resize calculator. For DOM edge scrolling, feed client coordinates to `createAutoScroll` from `one-touch/dom`, stop on release or cancellation and destroy on unmount.
- For live diagnosis, attach both `trace` and `onInput` from `createLiveDebugger` in `one-touch/devtools`. Check `getState().decisions` for the latest event or failure per plugin and `sample` for center motion. Use `inspectRecording` for earlier failures.
- For UI-thread pan, pinch and rotation, use `createReanimatedAdapter` from `one-touch/react-native-reanimated` with Gesture Handler, Reanimated and Worklets. See [React Native](references/platforms.md#react-native).
- For React Native, spread the `handlers` from `useNativeGesture` on a View. Import from `one-touch/react-native`. See [React Native](references/platforms.md#react-native) for manual forwarding.
- For native WeChat register `@one-touch/wechat/gesture`, `@one-touch/wechat/draggable`, `@one-touch/wechat/transform` or `@one-touch/wechat/gesture-group` in `usingComponents`. For ready-made controls, register the same package’s `image-preview`, `carousel`, `bottom-sheet` or `swipe-cell` component in `usingComponents`. See [native components](references/platforms.md#native-wechat-components).
- DOM bindings cancel active input on window blur, `pagehide` and document hiding. For manually forwarded input, call `gesture.cancel()` on interruption or page hide. Use `reset()` for silent cleanup with subscriptions retained. For permanent disposal detach listeners before `destroy()` on manually owned instances. Dispose animation frames and independent listeners too.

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

## Interaction presets and device capture

Import `createImagePreviewPreset`, `createCarouselPreset`, `createCanvasPreset`, `createDrawerPreset` or `createDragSortPreset` from `one-touch/presets`. Bind the returned manager once. Use the second argument’s `mapPoint` to convert canvas and equal-height row inputs to local coordinates. Replay captured frames without mapping them again. For scrolling lists, use viewport-local coordinates, provide `getScrollTop` and call `refresh()` after scrolling. Keep sort previews temporary until `commit` and call `cancel()` on interruption.

For `one-touch/presets`, bind `createSplitPanePreset` to the divider and exclude its thickness from `size`. Bind `createBoardPreset` once to the board, keep the original card in layout during preview, call `refresh()` after scrolling and remove the source before inserting at the committed target index. For `createImageCropPreset`, map input to source pixels with `mapPoint`, supply a valid initial rectangle and draw the selected area from the original image on each render.

Use `createGestureProfiler({ now: Date.now })` from `one-touch/devtools`. Pass its `trace` and `onInput` as the preset's second argument. Call `start()` before contact and `stop()` after release. Replay the returned recording with the same preset and clock. Check `metrics.truncated` before using it for regression. Enable `sharedTimeOrigin` only with a clock matching the input timestamps.
