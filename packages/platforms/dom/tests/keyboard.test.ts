import { expect, it, vi } from 'vitest'
import { bindKeyboard } from '../src/index.ts'

function setup() {
  const addEventListener =
    vi.fn<(name: string, listener: (event: unknown) => void) => void>()
  const target = {
    style: {
      touchAction: 'auto',
    },
    isContentEditable: false,
    matches: vi.fn<() => boolean>(() => false),
    addEventListener,
    removeEventListener: vi.fn<() => void>(),
  }
  const handle = vi.fn<(key: string, repeat: boolean) => boolean>(
    (key: string) => key === 'ArrowDown',
  )
  const detach = bindKeyboard(target, handle)
  const listener = addEventListener.mock.calls[0]![1]

  function press(fields: object = {}) {
    const preventDefault = vi.fn<() => void>()

    listener({
      target,
      key: 'ArrowDown',
      repeat: false,
      preventDefault,
      ...fields,
    })

    return preventDefault
  }

  return {
    target,
    handle,
    press,
    detach,
  }
}

it('consumes only handled keys and ignores stale callbacks', () => {
  const { handle, press, detach, target } = setup()

  expect(
    press({
      key: 'Escape',
    }),
  ).not.toHaveBeenCalled()
  expect(
    press({
      repeat: true,
    }),
  ).toHaveBeenCalledOnce()
  expect(handle).toHaveBeenLastCalledWith('ArrowDown', true)
  detach()
  detach()
  expect(target.removeEventListener).toHaveBeenCalledOnce()
  expect(press()).not.toHaveBeenCalled()
  expect(handle).toHaveBeenCalledTimes(2)
})

it('leaves editing, navigation, shortcuts and nested controls alone', () => {
  const { handle, press, target, detach } = setup()

  for (const flag of [
    'ctrlKey',
    'altKey',
    'shiftKey',
    'metaKey',
    'isComposing',
    'defaultPrevented',
  ]) {
    press({
      [flag]: true,
    })
  }

  press({
    target: {},
  })
  press({
    key: 'Tab',
  })
  target.isContentEditable = true
  press()
  target.isContentEditable = false
  target.matches.mockReturnValue(true)
  press()
  expect(handle).not.toHaveBeenCalled()
  detach()
})
