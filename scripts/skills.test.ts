// @vitest-environment happy-dom
/// <reference lib="dom" />
import { createGestureDriver } from '@one-touch/test-utils'
import { createDOMDriver } from '@one-touch/test-utils/dom'
import {
  createMiniGameDriver,
  createMiniProgramDriver,
} from '@one-touch/test-utils/miniprogram'
import { createGesture } from 'one-touch'
import { createNestedGesture } from 'one-touch/manager'
import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { expect, it, vi } from 'vitest'
import { createApp, nextTick } from 'vue'
import { mountCarousel } from '../skills/one-touch/examples/carousel.ts'
import { createEdgeManager } from '../skills/one-touch/examples/customRecognizer.ts'
import { mountDrag } from '../skills/one-touch/examples/dom.ts'
import { mountPreview } from '../skills/one-touch/examples/imagePreview.ts'
import { mountScene } from '../skills/one-touch/examples/minigame.ts'
import { createSurface } from '../skills/one-touch/examples/miniprogram.ts'
import { DragSurface } from '../skills/one-touch/examples/react.tsx'
import { mountRow } from '../skills/one-touch/examples/swipeToDelete.ts'
import VueSurface from '../skills/one-touch/examples/vue.vue'

function pointer(el: Element, type: string, clientX: number, pointerId = 1) {
  el.dispatchEvent(
    new PointerEvent(`pointer${type}`, {
      clientX,
      pointerId,
      pointerType: 'touch',
    }),
  )
}

function mount(host: HTMLElement, framework: string) {
  if (framework === 'Vue') {
    const app = createApp(VueSurface)

    app.mount(host)

    return () => app.unmount()
  }

  const root = createRoot(host)

  flushSync(() => root.render(createElement(DragSurface)))

  return () => root.unmount()
}

it.each(['React', 'Vue'])(
  'renders pre-threshold and release movement in %s',
  async framework => {
    const host = document.createElement('div')
    const unmount = mount(host, framework)
    const el = host.firstElementChild!

    for (const x of [12, 24]) {
      flushSync(() => {
        pointer(el, 'down', 0)
        pointer(el, 'move', 5)
        pointer(el, 'move', 9)
      })
      await nextTick()
      expect(el.textContent).toContain(`${x - 3}px`)
      flushSync(() => pointer(el, 'up', 12))
      await nextTick()
      expect(el.textContent).toContain(`${x}px`)
    }

    flushSync(() => {
      pointer(el, 'down', 0)
      pointer(el, 'move', 20)
      pointer(el, 'cancel', 20)
    })
    await nextTick()
    expect(el.textContent).toContain('24px')
    unmount()
    expect(host.childElementCount).toBe(0)
  },
)

it('allows edge navigation only on a real press', () => {
  const back = vi.fn<() => void>()
  const parent = createEdgeManager(back, () => {})
  const driver = createGestureDriver(() =>
    createNestedGesture([
      {
        gesture: createGesture(),
        accepts: acceptChild,
      },
      {
        gesture: parent,
      },
    ]),
  )

  driver.press({
    x: 150,
    y: 0,
  })
  driver.move({
    x: 10,
    y: 0,
  })
  driver.move({
    x: 80,
    y: 0,
  })
  driver.release()
  expect(back).not.toHaveBeenCalled()
  driver.press({
    x: 10,
    y: 0,
  })
  driver.move({
    x: 80,
    y: 0,
  })
  driver.release()
  expect(back).toHaveBeenCalledTimes(1)
  driver.destroy()
})

it('applies final pinch geometry and restores the preview on disposal', () => {
  const el = document.createElement('div')
  const image = document.createElement('div')

  vi.spyOn(el, 'getBoundingClientRect').mockReturnValue(
    new DOMRect(0, 0, 100, 100),
  )
  const dispose = mountPreview(el, image)

  pointer(el, 'down', 0)
  pointer(el, 'down', 10, 2)
  pointer(el, 'up', 30, 2)
  pointer(el, 'up', 0)
  expect(image.style.transform).toContain('scale(3)')
  const previous = image.style.transform

  pointer(el, 'down', 0)
  pointer(el, 'move', 50)
  pointer(el, 'cancel', 50)
  expect(image.style.transform).toBe(previous)
  dispose()
  expect(image.style.transform).toBe('')
})

it('commits a slide and rolls back an interrupted drag', () => {
  const el = document.createElement('div')

  Object.defineProperty(el, 'clientWidth', {
    value: 100,
  })
  const render = vi.fn<(index: number) => void>()
  const dispose = mountCarousel(el, 3, render)
  const driver = createDOMDriver(el)

  driver.press()
  driver.move({
    x: -50,
    y: 0,
  })
  driver.release()
  expect(render).toHaveBeenLastCalledWith(1)
  driver.press()
  driver.move({
    x: -50,
    y: 0,
  })
  driver.cancel()
  expect(render).toHaveBeenLastCalledWith(1)
  dispose()
  driver.destroy()
})

it('detaches drag and delete listeners', () => {
  const el = document.createElement('div')
  const button = document.createElement('button')

  Object.defineProperty(button, 'offsetWidth', {
    value: 60,
  })
  const render = vi.fn<(x: number) => void>()
  const stop = mountDrag(el, render)

  pointer(el, 'down', 0)
  pointer(el, 'move', 20)
  pointer(el, 'up', 30)
  expect(render).toHaveBeenLastCalledWith(30)
  stop()
  const remove = vi.fn<() => void>()
  const dispose = mountRow(el, button, remove)

  pointer(el, 'down', 60)
  pointer(el, 'move', 10)
  pointer(el, 'up', 10)
  expect(el.style.transform).toBe('translateX(-60px)')
  button.click()
  dispose()
  button.click()
  expect(remove).toHaveBeenCalledTimes(1)
  expect(render).toHaveBeenCalledTimes(2)
})

it('cleans up mini program and game bindings on hide and disposal', () => {
  const report = vi.fn<() => void>()
  const surface = createSurface(report)
  const program = createMiniProgramDriver(surface)

  program.tap()
  program.press()
  surface.onHide()
  program.release()
  surface.onUnload()
  program.tap()
  expect(report).toHaveBeenCalledTimes(1)
  const game = createMiniGameDriver()
  const scene = mountScene(game.target, report)

  game.tap()
  game.press()
  scene.onHide()
  game.release()
  scene.dispose()
  game.tap()
  expect(report).toHaveBeenCalledTimes(2)
  program.destroy()
  game.destroy()
})

function acceptChild(
  f: { isFirst: boolean; center: { x: number } },
  d: { x: number },
) {
  return f.isFirst ? f.center.x > 24 : d.x < 0
}
