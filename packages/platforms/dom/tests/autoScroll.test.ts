import { afterEach, expect, it, vi } from 'vitest'
import { createAutoScroll } from '../src/index.ts'

function frames() {
  let id = 0
  const queue = new Map<number, (time: number) => void>()

  vi.stubGlobal('requestAnimationFrame', (fn: (time: number) => void) => {
    queue.set(++id, fn)

    return id
  })
  vi.stubGlobal('cancelAnimationFrame', (key: number) => queue.delete(key))

  return {
    queue,
    tick(time: number) {
      const callbacks = [...queue.values()]

      queue.clear()

      for (const fn of callbacks) {
        fn(time)
      }
    },
  }
}

function viewport() {
  return {
    clientWidth: 200,
    clientHeight: 200,
    clientLeft: 2,
    clientTop: 3,
    scrollWidth: 400,
    scrollHeight: 400,
    scrollLeft: 0,
    scrollTop: 0,
    getBoundingClientRect() {
      return {
        left: 10,
        top: 20,
      }
    },
  }
}

afterEach(() => vi.unstubAllGlobals())
it('scrolls both axes with stationary input and hands off overflow', () => {
  const clock = frames()
  const container = viewport()

  container.scrollTop = 195
  const parent = viewport()
  const onScroll = vi.fn<() => void>()
  const scroll = createAutoScroll({
    container,
    parents: [parent],
    maxSpeed: 1000,
    onScroll,
  })

  scroll.update({
    x: 212,
    y: 223,
  })
  scroll.update({
    x: 212,
    y: 223,
  })
  expect(clock.queue.size).toBe(1)
  clock.tick(0)
  clock.tick(16)
  expect(container.scrollTop).toBe(200)
  expect(parent.scrollTop).toBe(11)
  expect(onScroll).toHaveBeenLastCalledWith({
    x: 16,
    y: 16,
  })
  clock.tick(24)
  expect(parent.scrollTop).toBe(19)
  scroll.update({
    x: 100,
    y: 100,
  })
  clock.tick(32)
  expect(clock.queue.size).toBe(0)
  scroll.update({
    x: 12,
    y: 23,
  })
  clock.tick(44)
  clock.tick(54)
  expect(container.scrollLeft).toBe(14)
  expect(container.scrollTop).toBe(190)
  scroll.stop()
  expect(clock.queue.size).toBe(0)
  scroll.update({
    x: 212,
    y: 223,
  })
  scroll.destroy()
  scroll.update({
    x: 212,
    y: 223,
  })
  expect(clock.queue.size).toBe(0)
})
it('preserves subpixels and stops during the callback', () => {
  const clock = frames()
  let top = 0
  const container = {
    ...viewport(),
    get scrollTop() {
      return top
    },
    set scrollTop(value: number) {
      top = Math.round(value)
    },
  }
  const scroll = createAutoScroll({
    container,
    axis: 'y',
    maxSpeed: 10,
    onScroll: () => scroll.stop(),
  })

  scroll.update({
    x: 212,
    y: 223,
  })

  for (let time = 0; time <= 60; time += 10) {
    clock.tick(time)
  }

  expect(top).toBe(1)
  expect(container.scrollLeft).toBe(0)
  expect(clock.queue.size).toBe(0)
})

it('sleeps at a hard boundary and resumes on a new direction', () => {
  const clock = frames()
  const container = viewport()
  const scroll = createAutoScroll({
    container,
    axis: 'y',
  })

  scroll.update({
    x: 100,
    y: 23,
  })
  clock.tick(0)
  clock.tick(16)
  expect(clock.queue.size).toBe(0)
  scroll.update({
    x: 100,
    y: 223,
  })
  clock.tick(32)
  clock.tick(52)
  expect(container.scrollTop).toBe(16)
  scroll.destroy()
})

it('locks horizontal scrolling and ignores a queued frame delivered after destruction', () => {
  const clock = frames()
  const container = viewport()
  const onScroll = vi.fn<() => void>()
  const scroll = createAutoScroll({
    container,
    axis: 'x',
    maxSpeed: 1000,
    onScroll,
  })

  scroll.update({
    x: 212,
    y: 223,
  })
  clock.tick(0)
  clock.tick(16)
  expect(container.scrollLeft).toBe(16)
  expect(container.scrollTop).toBe(0)
  const pending = [...clock.queue.values()]

  expect(pending).toHaveLength(1)
  scroll.destroy()
  pending[0]?.(32)
  expect(onScroll).toHaveBeenCalledOnce()
  expect(clock.queue.size).toBe(0)
})
