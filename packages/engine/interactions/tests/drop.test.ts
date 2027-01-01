import { expect, it, vi } from 'vitest'
import { createDropzone } from '../src/index.ts'
import type { DropzoneOptions } from '../src/index.ts'

const rect = {
  x: 0,
  y: 0,
  width: 100,
  height: 100,
}
const pointer = {
  x: 80,
  y: 10,
}
const getRect = () => ({
  ...rect,
  x: 60,
})

it.each<[NonNullable<DropzoneOptions<string>['overlap']>, boolean]>([
  ['pointer', true],
  ['center', false],
  ['intersection', true],
  [0.4, true],
  [0.41, false],
  [event => event.item === 'card', true],
])('tests overlap %s', (overlap, expected) => {
  const zones = createDropzone<string>({
    getRect,
    overlap,
  })

  zones.update('card', pointer, rect)
  expect(zones.drop()).toBe(expected)
  expect(zones.drop()).toBe(false)
})

it('arbitrates by priority, registration and eligibility, then measures on release', () => {
  const calls: string[] = []
  let enabled = true
  let x = 60
  const zones = createDropzone<string>()

  function add(
    name: string,
    priority: number,
    geometry = () => rect,
    accept: (item: string) => boolean = (item: string) => item === 'card',
  ) {
    return zones.register({
      priority,
      getRect: geometry,
      accept,
      onEnter: () => calls.push(`enter ${name}`),
      onLeave: () => calls.push(`leave ${name}`),
      onDrop: () => calls.push(`drop ${name}`),
    })
  }

  add('parent', 0)
  add(
    'child',
    1,
    () => ({
      ...rect,
      x,
    }),
    item => [enabled, item === 'card'].every(Boolean),
  )
  const remove = add('sibling', 0)

  zones.update('other', pointer, rect)
  zones.update('card', pointer, rect)
  zones.refresh()
  enabled = false
  zones.refresh()
  remove()
  remove()
  zones.refresh()
  enabled = true
  zones.refresh()
  x = 120
  expect(zones.drop()).toBe(true)
  expect(calls).toStrictEqual([
    'enter child',
    'leave child',
    'enter sibling',
    'leave sibling',
    'enter parent',
    'leave parent',
    'enter child',
    'leave child',
    'enter parent',
    'drop parent',
  ])
})

it('cancels, restarts and destroys without a stale commit', () => {
  const onDrop = vi.fn<() => void>()
  const onLeave = vi.fn<() => void>()
  const zones = createDropzone({
    getRect,
    onDrop,
    onLeave,
  })

  zones.update(1, pointer, rect)
  zones.cancel()
  zones.update(2, pointer, rect)
  zones.destroy()
  zones.update(3, pointer, rect)
  expect(zones.drop()).toBe(false)
  expect(onLeave).toHaveBeenCalledTimes(2)
  expect(onDrop).not.toHaveBeenCalled()
  expect(() =>
    zones.register({
      getRect,
    }),
  ).toThrow('Dropzone destroyed')
})

it.each([0, -1, 1.1, NaN])('rejects overlap %s', overlap => {
  expect(() =>
    createDropzone({
      getRect,
      overlap,
    }),
  ).toThrow(RangeError)
})
