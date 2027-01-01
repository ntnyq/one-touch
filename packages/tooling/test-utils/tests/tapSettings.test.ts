import { createManager } from '@one-touch/manager'
import { createBasicGesture, createTap } from '@one-touch/recognizers'
import { expect, it } from 'vitest'
import { createGestureDriver, createPluginTester } from '../src/index.ts'

it.each([
  [99, 12, 1],
  [99, 13, 0],
  [100, 12, 0],
] as const)(
  'matches releases after %i ms at distance %i across all entry points',
  (gap, x, expected) => {
    const doubleTap = {
      interval: 100,
      distance: 12,
    }
    const options = {
      tap: {
        doubleTap,
      },
    }
    let pairs = 0
    const onDoubleTap = () => {
      pairs++
    }
    const drivers = [
      createGestureDriver(clock =>
        createManager({
          plugins: [
            createTap({
              doubleTap,
            }),
          ],
          onDoubleTap,
          clock,
        }),
      ),
      createGestureDriver(clock =>
        createManager({
          plugins: [createTap()],
          onDoubleTap,
          clock,
          options,
        }),
      ),
      createGestureDriver(clock =>
        createBasicGesture({
          doubleTap,
          onDoubleTap,
          clock,
        }),
      ),
    ]
    const testers = [
      createPluginTester(createTap(), options),
      createPluginTester([createTap()], options),
      createPluginTester({
        plugins: [createTap()],
        options,
      }),
    ]

    function playPair(
      driver: Pick<(typeof drivers)[number], 'tap' | 'advance'>,
    ) {
      driver.tap({
        x: 0,
        duration: 0,
      })
      driver.advance(gap)
      driver.tap({
        x,
        duration: 0,
      })
    }

    for (const tester of testers) {
      playPair(tester)
      tester.assertEventCount('doubleTap', expected)
      tester.destroy()
    }

    for (const driver of drivers) {
      pairs = 0
      playPair(driver)
      expect(pairs).toBe(expected)
      driver.destroy()
    }
  },
)

it('rejects the removed tester alias and duplicate preset spelling', () => {
  const legacy = {
    doubleTap: {
      interval: 30,
    },
  }

  // @ts-expect-error Pair matching is configured under tap.
  expect(() => createPluginTester(createTap(), legacy)).toThrow('tap.doubleTap')
  expect(() =>
    createBasicGesture({
      // @ts-expect-error The built-in preset accepts only the top-level shortcut.
      tap: legacy,
    }),
  ).toThrow('top-level doubleTap')
})
