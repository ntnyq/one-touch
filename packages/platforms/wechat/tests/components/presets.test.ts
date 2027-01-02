import { expect, it, vi } from 'vitest'
import { createGallery } from '../../src/presets/gallery.ts'
import { createBottomSheet, createSwipeCell } from '../../src/presets/panels.ts'
import { mount, point } from '../surface.ts'

function gallery() {
  const photo = mount('transform', 'js')
  const data = {
    images: ['one', 'two'],
    current: 0,
    index: 0,
    swipeToClose: true,
    disabled: false,
  }
  const host = {
    data,
    triggerEvent: vi.fn<(event: string, detail: object) => void>(),
    selectComponent: () => Object.assign(photo.host, photo.methods),
    setData(patch: object) {
      Object.assign(data, patch)
    },
  }
  const { methods, lifetimes, observers } = createGallery(true)

  function swipe(x: number, y = 0, interrupt?: () => void) {
    methods.startSwipe.call(host, {
      type: 'touchstart',
      touches: [point(0)],
      changedTouches: [],
      timeStamp: 0,
    })
    interrupt?.()
    methods.finishSwipe.call(host, {
      type: 'touchend',
      touches: [],
      changedTouches: [point(x, y)],
      timeStamp: 80,
    })
  }

  return {
    host,
    photo,
    swipe,
    detach: () => lifetimes.detached.call(host),
    refresh: () => observers['images, current'].call(host),
  }
}

it('pages on the threshold, hands off at the edge and closes only on a downward swipe', () => {
  const { host, swipe, refresh } = gallery()

  swipe(-47)
  swipe(-48)
  swipe(-60)
  swipe(0, -50)
  swipe(10, 50)
  expect(host.triggerEvent.mock.calls).toStrictEqual([
    [
      'change',
      {
        current: 1,
      },
    ],
    [
      'handoff',
      {
        current: 1,
        delta: -60,
      },
    ],
    [
      'close',
      {
        current: 1,
      },
    ],
  ])
  host.data.images = []
  refresh()
  expect(host.data.index).toBe(0)
})

it('isolates preview instances, zoomed pans and detached contacts', () => {
  const a = gallery()
  const b = gallery()

  a.swipe(-80, 0, a.detach)
  a.photo.methods.zoomTo.call(a.photo.host, 2)
  a.swipe(-80)
  b.swipe(-80)
  expect(a.host.triggerEvent).not.toHaveBeenCalled()
  expect(b.host.data.index).toBe(1)
})

it('reports only native touch paging once', () => {
  const { host } = gallery()
  const { methods } = createGallery(false)

  for (const source of ['', 'touch', 'touch']) {
    methods.changePage.call(host, {
      detail: {
        source,
        current: 1,
      },
    })
  }

  expect(host.triggerEvent).toHaveBeenCalledExactlyOnceWith('change', {
    current: 1,
  })
})

function panel() {
  const data = {
    snapPoints: [320, -1, 120, 320, 200],
    initialIndex: 1,
    closeOnSwipe: true,
    heights: [] as number[],
    offsets: [] as number[],
    index: 0,
    rightWidth: 80,
    open: false,
    autoClose: true,
    disabled: false,
  }
  const drag = mount('pan', 'js', 'webview', true)
  const child = Object.assign(drag.host, drag.methods)

  return {
    data,
    triggerEvent: vi.fn<(event: string, detail: object) => void>(),
    selectComponent: () => child,
    setData(patch: object) {
      Object.assign(data, patch)
    },
  }
}

it('maps sorted unique sheet stops and deduplicates release and settle', () => {
  const host = panel()
  const sheet = createBottomSheet()

  sheet.lifetimes.attached.call(host)
  expect(host.data.offsets).toStrictEqual([200, 80, 0, -120])

  for (const y of [-50, -120, -120, 200]) {
    sheet.methods.commitSheet.call(host, {
      detail: {
        x: 0,
        y,
      },
    })
  }

  expect(host.triggerEvent.mock.calls).toStrictEqual([
    [
      'change',
      {
        index: 2,
        height: 320,
      },
    ],
    ['close', {}],
  ])
})

it('ignores cancelled cell transitions and closes on a tap', () => {
  const host = panel()
  const cell = createSwipeCell()

  cell.observers.rightWidth.call(host)
  const animate = vi
    .spyOn(host.selectComponent(), 'animateTo')
    .mockImplementation(() => {})
  const commit = (x: number, cancelled = false) =>
    cell.methods.commitCell.call(host, {
      detail: {
        x,
        y: 0,
        cancelled,
      },
    })

  commit(-80, true)
  commit(-80)
  cell.methods.tapCell.call(host)
  expect(animate).toHaveBeenCalledExactlyOnceWith({
    x: 0,
  })
  commit(0)
  expect(host.triggerEvent.mock.calls).toStrictEqual([
    ['open', {}],
    ['close', {}],
  ])
})

it('keeps the current image dimensions when an earlier load finishes late', () => {
  const { host, swipe } = gallery()
  const { methods } = createGallery(true)

  swipe(-60)

  for (const [src, width] of [
    ['two', 240],
    ['one', 480],
  ] as const) {
    methods.measureImage.call(host, {
      detail: {
        width,
        height: 100,
      },
      currentTarget: {
        dataset: {
          src,
        },
      },
    })
  }

  expect(host.data).toMatchObject({
    imageWidth: 240,
    imageHeight: 100,
  })
})

it('hands off outward gestures only from the non-circular carousel edge', () => {
  const { host } = gallery()
  const { methods } = createGallery(false)

  for (const circular of [true, false]) {
    Object.assign(host.data, {
      circular,
    })
    methods.startSwipe.call(host, {
      type: 'touchstart',
      timeStamp: 0,
      touches: [point(0)],
      changedTouches: [],
    })
    methods.finishCarousel.call(host, {
      type: 'touchend',
      timeStamp: 50,
      touches: [],
      changedTouches: [point(50)],
    })
  }

  expect(host.triggerEvent).toHaveBeenCalledExactlyOnceWith('handoff', {
    current: 0,
    delta: 50,
  })
})

it('pages backward while the preview component is not mounted', () => {
  const { host, swipe, photo } = gallery()

  host.data.index = 1
  Object.assign(host, {
    selectComponent: () => undefined,
  })
  swipe(60)
  expect(host.data.index).toBe(0)
  expect(host.triggerEvent).toHaveBeenCalledExactlyOnceWith('change', {
    current: 0,
  })
  photo.detach()
})

it('restores default sheet heights when the parent clears all usable stops', () => {
  const host = panel()
  const sheet = createBottomSheet()

  sheet.lifetimes.attached.call(host)
  host.data.snapPoints = [0, -1, Number.NaN]
  host.data.initialIndex = Number.NaN
  host.data.closeOnSwipe = false
  sheet.observers['snapPoints, initialIndex, closeOnSwipe'].call(host)
  expect(host.data.heights).toStrictEqual([120, 360])
  expect(host.data.index).toBe(0)
  expect(host.data.offsets).toHaveLength(host.data.heights.length)
  expect(host.data.offsets[0]).toBe(0)
  expect(host.triggerEvent).not.toHaveBeenCalled()
})

it('resets an open cell on invalid width and skips automatic closure when disabled', () => {
  const host = panel()
  const cell = createSwipeCell()
  const animate = vi.spyOn(host.selectComponent(), 'animateTo')

  Object.assign(host.data, {
    open: true,
    disabled: true,
    rightWidth: 0,
  })
  cell.methods.tapCell.call(host)
  expect(animate).not.toHaveBeenCalled()
  cell.observers.rightWidth.call(host)
  expect(host.data.open).toBe(false)
  expect(host.data.offsets).toStrictEqual([
    -cell.properties.rightWidth.value,
    0,
  ])
  expect(host.triggerEvent).not.toHaveBeenCalled()
})
