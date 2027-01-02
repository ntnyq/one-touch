import { readFileSync } from 'node:fs'
import { it, expect } from 'vitest'
import { page } from './page.ts'

const TOUCH_PHASES = ['Start', 'Move', 'End', 'Cancel'] as const

it.each([
  ['axml', 'onTouchStart onTouchMove onTouchEnd onTouchCancel'],
  ['ttml', 'bindtouchstart bindtouchmove bindtouchend bindtouchcancel'],
  ['ksml', 'bindtouchstart bindtouchmove bindtouchend bindtouchcancel'],
  ['swan', 'bindtouchstart bindtouchmove bindtouchend bindtouchcancel'],
  ['mpx', 'bindtouchstart bindtouchmove bindtouchend bindtouchcancel'],
] as const)(
  'routes the %s template to independent page sessions',
  (extension, attributes) => {
    const template = readFileSync(
      new URL(`./index.${extension}`, import.meta.url),
      'utf8',
    )
    const bindings = attributes.split(' ')

    for (const [index, key] of (
      ['start', 'move', 'end', 'cancel'] as const
    ).entries()) {
      expect(template).toContain(`${bindings[index]}="${key}"`)
      expect(typeof page[key]).toBe('function')
    }

    const first = {
      ...page,
      setData() {},
    }
    const second = {
      ...page,
      setData() {},
    }
    const touch = {
      identifier: 0,
      clientX: 5,
      clientY: 8,
    }
    const event = {
      touches: [touch],
      changedTouches: [touch],
      timeStamp: 0,
    }

    first.onLoad()
    second.onLoad()
    expect(first.start(event)?.rawEvent).toBe(event)
    second.start(event)
    first.onHide()
    expect(first.move(event)).toBeUndefined()
    expect(
      second.end({
        ...event,
        touches: [],
      })?.isLast,
    ).toBe(true)
    first.start(event)
    expect(first.cancel(event)?.isLast).toBe(true)
    first.onUnload()
    second.onUnload()
    expect(first.start(event)).toBeUndefined()

    for (let i = 0; i < 2; i++) {
      first.onLoad()
      const added = {
        ...touch,
        identifier: 2,
        clientX: 25,
      }

      expect(first.start(event)?.isFirst).toBe(true)
      expect(
        first
          .start({
            touches: [added, touch],
            changedTouches: [added],
            timeStamp: 1,
          })
          ?.points.map(point => point.id),
      ).toStrictEqual([0, 2])
      expect(
        first.end({
          touches: [added],
          changedTouches: [touch],
          timeStamp: 2,
        })?.center.x,
      ).toBe(25)
      first.onUnload()
      expect(first.move(event)).toBeUndefined()
    }
  },
)

it.each(['uni-app', 'taro-vue'])(
  'forwards every touch phase to the matching handler in %s',
  platform => {
    const source = readFileSync(
      new URL(`../${platform}/src/Surface.vue`, import.meta.url),
      'utf8',
    )

    for (const phase of TOUCH_PHASES) {
      expect(source).toContain(`@touch${phase.toLowerCase()}="onTouch${phase}"`)
    }
  },
)

it('forwards each Taro React touch prop to the corresponding handler', () => {
  const source = readFileSync(
    new URL('../taro-react/src/Surface.tsx', import.meta.url),
    'utf8',
  )

  for (const phase of TOUCH_PHASES) {
    const handler = `onTouch${phase}`

    expect(source).toMatch(
      new RegExp(`${handler}=\\{[^}]*handlers\\.${handler}\\(`),
    )
  }
})
