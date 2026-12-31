# Test a gesture

Install `@one-touch/test-utils` separately as a development dependency matching the SDK. For [the hold regression](../examples/gesture.test.ts) also install Vitest, copy the file to the app's test directory and run `pnpm exec vitest run tests/gesture.test.ts` with the actual destination path. The driver itself has no test runner requirement.

## Choose the input layer

- For recognition use `createGestureDriver(clock => createGesture({ clock, ...options }))`. Keep the supplied clock. Use `press({ id: 1, x: 10, y: 20 })`, `advance(ms)`, `move({ id: 1, x: 30, y: 20 })` and `release(1)`. Add a second ID before releasing the first to test partial lifts. The direct driver owns its manager. Destroy it in a finally block.
- For bindings share `createTestClock()` from the test package root with the manager. Use `createDOMDriver(element, clock)` from `@one-touch/test-utils/dom` after binding. Use `createMiniProgramDriver(handlers, clock)` or `createMiniGameDriver(clock)` from `@one-touch/test-utils/miniprogram`. Bind the game driver's `target`. Destroy platform drivers, unbind and dispose the manager separately.
- For Playwright import `createPlaywrightDriver` from `@one-touch/test-utils/playwright`. Use `const driver = await createPlaywrightDriver(page.locator('#surface'))`. Await each operation and `await driver.destroy()` in finally. Synthetic input targets the element directly. For native scrolling and pointer capture use Chromium with `hasTouch: true` and pass `{ mode: 'cdp' }` as the second driver argument. Use main-document locators and one active CDP driver per page. Coordinates default to CSS pixels relative to first press bounds. `advance(ms)` waits in real time.

Test just before and at a deadline. Due logical timers run before input at the same timestamp. Check `clock.getTime()` and `clock.getPendingCount()` after cancel. Assert event order and payloads, then repeat after remount.

## Record and replay

Import `createRecorder`, `replay`, `createDebugger` and `inspectRecording` from `one-touch/devtools`. Pass `onInput: recorder.onInput` from `const recorder = createRecorder()` at session creation. Call `recorder.start()` before the first press and `const recording = recorder.stop()` after the final lift. Save JSON before unmount. End captures before silent resets or configuration changes.

```ts
import { createGesture } from 'one-touch'
import { createDebugger, replay } from 'one-touch/devtools'

export async function inspectHold(json: string) {
  const inspector = createDebugger()
  const events: number[] = []
  await replay(json, clock =>
    createGesture({
      clock,
      trace: inspector.trace,
      longPress: { delay: 500 },
      onLongPress: frame => events.push(frame.duration),
    }),
  )
  return { events, state: inspector.getState() }
}
```

Recreate the original options, rules and listeners. Tracing alone does not subscribe to optional events. Input is already mapped. Replay with identity mapping and the supplied logical clock. Replay disposes the manager. Compare `inspectRecording(recording, options => createGesture(options))` across builds for changed timestamps, velocities and matrices. Keep device, viewport and pixel ratio alongside the capture.

In Playground, expand **Recognizers, composition and custom plugin**. Enable `travel`, choose an axis and distance, then compare `race` against `exclusive`, `sequence` or `simultaneous` for two distinct plugins in priority order. Travel fires once at the first qualifying single-finger move. Enable or disable each plugin independently. JSON stores the policy and settings. The generated Vitest file embeds the plugin and asserts payloads, order and times. To adapt the plugin locally edit `examples/vanilla/inspectPreset.ts` and rebuild. Imported JSON selects registered code only. Replay preserves `isHandoff`.

Use identical timestamps, IDs and final coordinates across adapters. Start with two contacts at x = 0 and 10, then lift both at 0 and 30 without a move. With no WXS bounds or origin correction, expect x = 10 and scale = 3 in the WXS commit, native UTS `transformEnd` and TypeScript `onTransformEnd`. Repeat with reversed contact order and separate lifts. Keep the remaining contact in `touches` and the lifted one in `changedTouches`.

Save the Playground export as `gesture.test.ts` in the test directory of a project with Vitest and one-touch. Run `pnpm exec vitest run tests/gesture.test.ts`. Check event names, times and payloads. The generated test allows floating-point rounding across engines. In the one-touch repository run `pnpm run test:contracts` to exercise all skill examples and verify bilingual export lists.

The Playwright driver rejects `advance`, `tap` and `drag` durations above 2,147,483,647 ms with `RangeError` before changing contacts or sending input. Use a logical clock for longer delays.
