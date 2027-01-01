import { createPluginTester } from '@one-touch/test-utils'
import { createRaceRule } from 'one-touch/manager'
import {
  createLongPress,
  createMultiTouch,
  createPan,
  createTap,
} from 'one-touch/recognizers'

/**
 * Fixed expectations let a change in timing or distance produce a real failure.
 */
export const CHECKS = [
  {
    key: 'benchHold',
    action: 'benchUp',
    at: 300,
    expected: ['longPress'],
  },
  {
    key: 'benchRace',
    action: 'benchMove',
    at: 299,
    expected: ['panStart', 'pan', 'panEnd'],
  },
  {
    key: 'benchPair',
    action: 'benchTap',
    at: 299,
    expected: ['tap', 'tap', 'doubleTap'],
  },
  {
    key: 'benchLimit',
    action: 'benchMove',
    at: 100,
    expected: ['panStart', 'pan', 'panEnd'],
  },
  {
    key: 'benchContact',
    action: 'benchSecond',
    at: 100,
    expected: ['multiTouchStart', 'multiTouchEnd'],
  },
  {
    key: 'benchCancel',
    action: 'benchAbort',
    at: 299,
    expected: [],
  },
] as const
type Check = (typeof CHECKS)[number]
interface Settings {
  check: Check
  at: number
  delay: number
  distance: number
  threshold: number
}

function install({ check, delay, threshold }: Settings) {
  switch (check.key) {
    case 'benchPair':
      return createPluginTester(
        createTap({
          doubleTap: {
            interval: delay,
          },
        }),
      )
    case 'benchContact':
      return createPluginTester(createMultiTouch())
    case 'benchLimit':
      return createPluginTester(
        createPan({
          threshold,
        }),
      )
    case 'benchRace':
      return createPluginTester({
        plugins: [
          createLongPress({
            delay,
          }),
          createPan({
            threshold,
          }),
        ],
        rules: [createRaceRule('longPress', 'pan')],
      })
    case 'benchHold':
    case 'benchCancel':
      break
  }

  return createPluginTester(
    createLongPress({
      delay,
    }),
  )
}

export function timeline({ check, at, delay, distance }: Settings) {
  const events: {
    at: number
    label: Check['action'] | 'benchDown' | 'benchFinish'
    detail: string
  }[] = [
    {
      at: 0,
      label: check.key === 'benchPair' ? 'benchTap' : 'benchDown',
      detail: '',
    },
    {
      at,
      label: check.action,
      detail: check.action === 'benchMove' ? `${distance} px` : '',
    },
  ]

  if (check.action === 'benchMove' || check.action === 'benchSecond') {
    events.push({
      at: at + 30,
      label: 'benchUp',
      detail: '',
    })
  }

  events.push({
    at: at + delay + 50,
    label: 'benchFinish',
    detail: '',
  })

  return events
}

function applyInput(
  driver: ReturnType<typeof install>,
  input: ReturnType<typeof timeline>[number],
  settings: Settings,
) {
  switch (input.label) {
    case 'benchDown':
      driver.press({
        id: 1,
        x: 0,
        y: 0,
      })
      break
    case 'benchTap':
      driver.press({
        id: 1,
        x: 0,
        y: 0,
      })
      driver.release(1)
      break
    case 'benchMove':
      driver.move({
        id: 1,
        x: settings.distance,
        y: 0,
      })
      break
    case 'benchSecond':
      driver.press({
        id: 2,
        x: settings.distance,
        y: 0,
      })
      break
    case 'benchUp':
      if (settings.check.key === 'benchContact') {
        driver.release(2)
      }

      driver.release(1)
      break
    case 'benchFinish':
      return
    case 'benchAbort':
      driver.cancel()
      break
  }
}

export function runCheck(settings: Settings, time: number) {
  const driver = install(settings)
  const inputs = timeline(settings)

  try {
    for (const input of inputs) {
      if (input.at > time) {
        break
      }

      driver.advance(input.at - driver.clock.getTime())

      applyInput(driver, input, settings)
    }

    driver.advance(time - driver.clock.getTime())
    const events = driver.events.map(event => event.name)
    const pending = driver.clock.getPendingCount()
    const contacts = driver.points.length

    return {
      events,
      pending,
      contacts,
      passed:
        events.join() === settings.check.expected.join()
        && !pending
        && !contacts,
    }
  } finally {
    driver.destroy()
  }
}
