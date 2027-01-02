import { expect, it, vi, afterEach } from 'vitest'
import { isTransformInstance } from '../../src/index.ts'
import { mount, point } from '../surface.ts'

afterEach(() => {
  vi.useRealTimers()
})

const viewport = {
  left: 20,
  top: 30,
  width: 200,
  height: 200,
}

it('maps original pixels through fitting, rotation and zoom around a client point', () => {
  const { data, methods, host } = mount('transform', 'js')

  Object.assign(data, {
    viewport,
    contentWidth: 400,
    contentHeight: 200,
    fit: 'contain',
    autoBounds: true,
  })
  const photo = Object.assign(host, methods)

  expect(isTransformInstance(photo)).toBe(true)
  expect(
    isTransformInstance({
      zoomTo() {},
    }),
  ).toBe(false)
  const focus = {
    x: 170,
    y: 130,
  }
  const pixel = photo.screenToContent(focus)

  expect(pixel).toStrictEqual({
    x: 300,
    y: 100,
  })
  photo.zoomTo(2, focus)
  expect(photo.contentToScreen(pixel)).toStrictEqual(focus)
  photo.zoomBy(1.5, focus)
  expect(data.view.x).toBe(-100)
  photo.rotateTo(90)
  expect(data.view.x).toBeCloseTo(-50)
  const roundTrip = photo.screenToContent(photo.contentToScreen(pixel))

  expect(roundTrip.x).toBeCloseTo(pixel.x)
  expect(roundTrip.y).toBeCloseTo(pixel.y)
  photo.fitToView()
  expect(data.view).toStrictEqual({
    scale: 1,
    x: 0,
    y: 0,
    rotation: 0,
  })
  expect(() => photo.zoomBy(0)).toThrow(RangeError)
})

it.each(['js', 'wxs'] as const)(
  'anchors double taps, pinches and scale recovery in %s',
  mode => {
    vi.useFakeTimers()
    const { data, send, refresh, methods, host } = mount('transform', mode)

    Object.assign(data, {
      viewport,
      autoBounds: true,
      fit: 'cover',
      doubleTapScale: 2,
      maxScale: 3,
      scaleRebound: 0.3,
    })
    refresh()

    for (const t of [0, 100]) {
      send('touchstart', t, [point(150, 130)])
      send('touchend', t + 20, [], [point(150, 130)])
    }

    expect(data.view).toMatchObject({
      x: -30,
      scale: 2,
    })
    methods.reset.call(host)
    send('touchstart', 300, [point(140, 130), point(160, 130, 2)])
    send('touchmove', 320, [point(130, 130), point(170, 130, 2)])
    send('touchend', 340, [], [point(130, 130), point(170, 130, 2)])
    expect(data.view).toMatchObject({
      x: -30,
      scale: 2,
    })
    send('touchstart', 400, [point(100, 130), point(140, 130, 2)])
    send('touchmove', 420, [point(60, 130), point(180, 130, 2)])
    send('touchend', 440, [], [point(60, 130), point(180, 130, 2)])
    expect(methods.getTransform.call(host).scale).toBeGreaterThan(3)
    vi.runAllTimers()
    expect(data.view.scale).toBe(3)
  },
)

it('discards obsolete layout queries and recenters after resize', () => {
  const { data, host, methods, detach } = mount('transform', 'js')
  const queue: ((rects: (typeof viewport)[]) => void)[] = []
  const photo = Object.assign(host, methods, {
    createSelectorQuery() {
      return {
        select() {
          return {
            boundingClientRect() {},
          }
        },
        exec: (done: (typeof queue)[number]) => queue.push(done),
      }
    },
  })

  Object.assign(data, {
    contentWidth: 400,
    contentHeight: 200,
    autoBounds: true,
    fit: 'none',
  })
  photo.refreshBounds()
  photo.refreshBounds()
  queue[1]?.([viewport])
  photo.setTransform({
    x: 200,
  })
  expect(data.view.x).toBe(100)
  queue[0]?.([
    {
      ...viewport,
      width: 800,
    },
  ])
  expect(data.view.x).toBe(100)
  photo.refreshBounds()
  queue[2]?.([
    {
      ...viewport,
      width: 800,
    },
  ])
  expect(data.view.x).toBe(0)
  photo.refreshBounds()
  detach()
  queue[3]?.([viewport])
  expect(data.viewport?.width).toBe(800)
})

it('remeasures on show and ignores resize responses from the previous page session', () => {
  const { host, data, refresh, hide, show, resize, detach } = mount(
    'transform',
    'js',
  )
  const queue: ((rects: (typeof viewport)[]) => void)[] = []

  Object.assign(host, {
    createSelectorQuery() {
      return {
        select() {
          return {
            boundingClientRect() {},
          }
        },
        exec: (done: (typeof queue)[number]) => queue.push(done),
      }
    },
  })
  data.doubleTapScale = 2
  refresh()
  queue.shift()?.([viewport])
  expect(data.slotStyle).toBe('')
  resize()
  hide()
  resize()
  show()
  show()
  expect(queue).toHaveLength(2)
  queue[1]?.([
    {
      ...viewport,
      width: 360,
    },
  ])
  queue[0]?.([
    {
      ...viewport,
      width: 180,
    },
  ])
  expect(data.viewport?.width).toBe(360)
  expect(data.visible).toBe(true)
  detach()
})
