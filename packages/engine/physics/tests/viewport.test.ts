import { expect, it } from 'vitest'
import { createViewport } from '../src/index.ts'

function createTestViewport() {
  return createViewport(
    () => ({
      width: 200,
      height: 100,
    }),
    4,
  )
}

it('defaults the pivot and delta independently at the maximum scale', () => {
  const pivot = {
    x: 20,
    y: 10,
  }
  const delta = {
    x: 5,
    y: -3,
  }

  expect(createTestViewport().zoom(5)).toStrictEqual({
    scale: 4,
    x: 0,
    y: 0,
  })
  expect(
    createTestViewport().zoom(5, {
      pivot,
    }),
  ).toStrictEqual({
    scale: 4,
    x: -60,
    y: -30,
  })
  expect(
    createTestViewport().zoom(5, {
      delta,
    }),
  ).toStrictEqual({
    scale: 4,
    x: 20,
    y: -12,
  })
  expect(
    createTestViewport().zoom(5, {
      pivot,
      delta,
    }),
  ).toStrictEqual({
    scale: 4,
    x: -40,
    y: -42,
  })
})

it('projects a moving focus and clamps both dimensions', () => {
  const v = createTestViewport()

  expect(
    v.zoom(2, {
      pivot: {
        x: 20,
        y: 10,
      },
      delta: {
        x: 5,
        y: -3,
      },
    }),
  ).toStrictEqual({
    x: -10,
    y: -16,
    scale: 2,
  })
  expect(
    v.pan({
      x: 500,
      y: -500,
    }),
  ).toStrictEqual({
    x: 100,
    y: -50,
    scale: 2,
  })
  expect(v.zoom(0)).toStrictEqual({
    x: 0,
    y: 0,
    scale: 1,
  })
  expect(() => v.zoom(Number.NaN)).toThrow(RangeError)
})

it('projects velocity before snapping, and interrupts stale frames on retouch', () => {
  const v = createTestViewport()

  v.zoom(2)
  const releaseViewport = () =>
    v.release(
      {
        x: 0.4,
        y: -1,
      },
      {
        x: [0, 90],
      },
    )
  const stale = releaseViewport()
  const { view } = stale(16)

  expect(view.x).toBeGreaterThan(0)
  v.interrupt()
  expect(stale(500)).toStrictEqual({
    view,
    isDone: true,
  })
  expect(releaseViewport()(2000)).toStrictEqual({
    view: {
      x: 90,
      y: -50,
      scale: 2,
    },
    isDone: true,
  })
})

it('rebounds from elastic overscroll and decays on the free axis', () => {
  const v = createTestViewport()

  v.zoom(2)
  expect(
    v.pan(
      {
        x: 120,
        y: 0,
      },
      20,
    ).x,
  ).toBe(110)
  const sample = v.release({
    x: 1,
    y: 0.11,
  })

  expect(sample(16).view.x).toBeGreaterThan(100)
  const { view } = sample(2000)

  expect(view.x).toBe(100)
  expect(view.y).toBeCloseTo(20)
})

it('resumes dragging from the displayed offset before the first release sample', () => {
  const viewport = createTestViewport()

  viewport.zoom(2)
  const displayed = viewport.pan(
    {
      x: 120,
      y: 0,
    },
    20,
  )
  const sample = viewport.release({
    x: 0,
    y: 0,
  })
  const resumed = viewport.pan({
    x: -15,
    y: 0,
  })

  expect(resumed.x).toBe(displayed.x - 15)
  expect(sample(16)).toStrictEqual({
    view: resumed,
    isDone: true,
  })
})

it('resumes both spring axes without compressing the display twice', () => {
  const v = createTestViewport()

  v.zoom(2)
  v.pan(
    {
      x: 140,
      y: -90,
    },
    40,
  )
  const zero = {
    x: 0,
    y: 0,
  }
  const sample = v.release(zero)
  const before = sample(16).view

  v.interrupt()
  const after = v.pan(zero, 40)

  expect(after.x).toBeCloseTo(before.x, 12)
  expect(after.y).toBeCloseTo(before.y, 12)
  expect(sample(100).view).toStrictEqual(after)
  expect(
    v.pan(
      {
        x: -1,
        y: 1,
      },
      40,
    ).x,
  ).toBeLessThan(after.x)
})

it('restores a bounded transform and invalidates outstanding motion', () => {
  const v = createTestViewport()
  const saved = {
    x: 40,
    y: -20,
    scale: 2,
  }

  v.restore(saved)
  const stale = v.release({
    x: 1,
    y: 0,
  })
  const view = v.restore({
    x: -500,
    y: 500,
    scale: 5,
  })

  expect(view).toStrictEqual({
    x: -300,
    y: 150,
    scale: 4,
  })
  expect(stale(100)).toStrictEqual({
    view,
    isDone: true,
  })
  expect(
    v.restore({
      ...saved,
      scale: 0,
    }),
  ).toStrictEqual({
    x: 0,
    y: 0,
    scale: 1,
  })
  expect(v.restore(saved)).toStrictEqual(saved)
})

it('preserves the current transform and motion after invalid restores', () => {
  const v = createTestViewport()
  const view = v.zoom(2)
  const sample = v.release({
    x: 1,
    y: 0,
  })

  for (const field of ['x', 'y', 'scale']) {
    expect(() =>
      v.restore({
        ...view,
        [field]: Number.NaN,
      }),
    ).toThrow(RangeError)
    expect(v.getState()).toStrictEqual(view)
  }

  expect(sample(16).view.x).toBeGreaterThan(0)
})
