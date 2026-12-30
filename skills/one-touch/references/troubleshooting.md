# Diagnose unexpected behavior

Start with one surface and a short input sequence. Inspect `onInput` for accepted phases, contact IDs, centers and timestamps. When frames arrive but the expected callback does not, use [a trace and replay](testing.md) to isolate recognition and rule decisions.

| Symptom                              | Check and correction                                                                                                                                                          |
| ------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Every callback fires twice           | Look for both a DOM ref and forwarded handlers, multiple managers on one surface, or listeners left after remount. Count accepted starts per physical press.                  |
| Tap acts before double tap           | Move the exclusive action to `onSingleTap`. Keep `onTap` only for immediate feedback that can precede a double tap.                                                           |
| Hold appears after navigation        | Forward touchcancel, cancel on page hide and destroy on permanent disposal. Advance a logical clock past the delay after cancellation.                                        |
| No events after a change             | Check the root import, registered plugins, global pause and per-plugin exclusions. Begin a fresh press after changing thresholds. Check `isFirst` and millisecond timestamps. |
| Drag stalls until release            | Inspect exclusive priority. A higher-priority swipe buffers pan. Choose [a race](composition.md) for immediate first-emission feedback.                                       |
| Horizontal drag blocks scrolling     | Align `pan.axis: 'x'` with `touchAction: 'pan-y'`. Inspect ancestors and host propagation. Test with native touch input.                                                      |
| Second finger leaves a row displaced | Restore committed state on `onPanCancel`. Wait for a fresh session before resuming one-finger pan.                                                                            |
| Zoom drifts or jumps                 | Compare client, local and buffer coordinates. Check transform origin and pixel ratio. Apply [one transform](transform.md) and verify contact changes have neutral increments. |
| Rerender interrupts a gesture        | Inspect plugin and mapper identities and changing thresholds. Keep the same surface mounted and reuse plugin objects.                                                         |
| Mini program never ends a gesture    | Inspect the last forwarded event. Remaining contacts belong in `touches` and lifted IDs in `changedTouches`. Check hide and unload separately.                                |
| Replay differs from the device       | Restore subscriptions and rules, supply the replay clock, and remove repeated coordinate mapping. Check that the recording includes the last lift.                            |

## Reproduce a hold firing after page hide

Use `@one-touch/test-utils` to simulate hiding a page 20 ms before a hold would fire. Compare the same input with and without cancellation. The driver shares its clock with the recognizer, so the check needs no real-time delay.

```ts
import { createGestureDriver } from '@one-touch/test-utils'
import { createGesture } from 'one-touch'

function countHolds(cancelOnHide: boolean) {
  let holds = 0
  const driver = createGestureDriver(clock =>
    createGesture({
      clock,
      longPress: { delay: 500 },
      onLongPress() {
        holds += 1
      },
    }),
  )

  try {
    driver.press()
    driver.advance(480)
    if (cancelOnHide) driver.gesture.cancel()
    driver.advance(40)
    return holds
  } finally {
    driver.destroy()
  }
}

console.log(countHolds(false)) // 1
console.log(countHolds(true)) // 0
```

If the second result is zero but the app still fires a hold, check that the hide callback cancels the same manager that received the press. Look for another binding that owns a separate timer.

After the fix, repeat the original sequence and one interruption. Assert the final rendered position and callback count.
