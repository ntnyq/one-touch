import { expect, it } from 'vitest'
import { consumeScroll } from '../src/index.ts'

it('accounts for scroll direction, layout changes and both edges', () => {
  const el = {
    scrollLeft: 5,
    scrollTop: 80,
    scrollWidth: 120,
    scrollHeight: 200,
    clientWidth: 100,
    clientHeight: 100,
  }

  expect(
    consumeScroll(
      el,
      {
        x: 2,
        y: -36,
      },
      'y',
    ),
  ).toStrictEqual({
    x: 2,
    y: -20,
  })
  expect(el.scrollTop).toBe(100)
  expect(
    consumeScroll(el, {
      x: 0,
      y: -20,
    }),
  ).toStrictEqual({
    x: 0,
    y: 0,
  })
  expect(
    consumeScroll(
      el,
      {
        x: 12,
        y: 1,
      },
      'y',
    ),
  ).toStrictEqual({
    x: 0,
    y: 0,
  })
  expect(
    consumeScroll(el, {
      x: 12,
      y: 1,
    }),
  ).toStrictEqual({
    x: 5,
    y: 1,
  })
  expect(el.scrollLeft).toBe(0)
  el.scrollHeight = 300
  expect(
    consumeScroll(el, {
      x: 0,
      y: -20,
    }),
  ).toStrictEqual({
    x: 0,
    y: -20,
  })
})

it('retains fractional pixels until a real boundary and prefers horizontal ties', () => {
  let top = 3
  const el = {
    get scrollTop() {
      return top
    },
    set scrollTop(n) {
      top = Math.round(n)
    },
    scrollLeft: 3,
    scrollHeight: 120,
    clientHeight: 100,
    scrollWidth: 120,
    clientWidth: 100,
  }

  for (let i = 0; i < 10; i++) {
    expect(
      consumeScroll(el, {
        x: 0,
        y: 0.1,
      }).y,
    ).toBe(0.1)
  }

  expect(top).toBe(2)
  expect(
    consumeScroll(el, {
      x: 0,
      y: 3,
    }).y,
  ).toBeCloseTo(2)
  consumeScroll(el, {
    x: 1,
    y: 1,
  })
  expect(el.scrollLeft).toBe(2)
})
