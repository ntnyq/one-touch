// @vitest-environment happy-dom
/// <reference lib="dom" />
import assert from 'node:assert/strict'
import { VERSION as compilerVersion } from '@angular/compiler'
import { Component, signal, VERSION } from '@angular/core'
import { TestBed } from '@angular/core/testing'
import {
  BrowserTestingModule,
  platformBrowserTesting,
} from '@angular/platform-browser/testing'
import { createDOMDriver } from '@one-touch/test-utils/dom'
import { createTap } from 'one-touch/recognizers'
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest'
import {
  injectGesture,
  injectPluginGesture,
  OneTouchDirective,
} from '../src/index.ts'

beforeAll(() => {
  assert.equal(compilerVersion.full, VERSION.full)
  TestBed.initTestEnvironment(BrowserTestingModule, platformBrowserTesting())
})

afterEach(() => {
  TestBed.resetTestingModule()
})

afterAll(() => {
  TestBed.resetTestEnvironment()
})

it('updates callbacks without interrupting an active contact and releases the host', () => {
  const first = vi.fn<() => void>()
  const next = vi.fn<() => void>()
  const listener = signal(first)

  class Surface {
    readonly binding = injectGesture(() => ({
      onTap: listener(),
      pointerTypes: ['touch'],
      touchAction: 'none',
    }))
  }

  Component({
    template: '',
  })(Surface)
  const fixture = TestBed.createComponent(Surface)
  const el: unknown = fixture.nativeElement

  assert(el instanceof HTMLElement)
  const driver = createDOMDriver(el)

  fixture.detectChanges()
  driver.press()
  listener.set(next)
  fixture.detectChanges()
  driver.release()
  expect(first).not.toHaveBeenCalled()
  expect(next).toHaveBeenCalledOnce()
  fixture.destroy()
  driver.tap()
  expect(next).toHaveBeenCalledOnce()
  expect(el.style.touchAction).not.toBe('none')
  driver.destroy()
})

it('binds explicit plugins independently on each mount', () => {
  const onTap = vi.fn<() => void>()

  class Surface {
    readonly binding = injectPluginGesture({
      plugins: [createTap()],
      options: {
        tap: {
          tolerance: 7,
        },
      },
      onTap,
    })
  }

  Component({
    template: '',
  })(Surface)

  for (let i = 0; i < 2; i++) {
    const fixture = TestBed.createComponent(Surface)
    const element: unknown = fixture.nativeElement

    assert(element instanceof HTMLElement)
    const driver = createDOMDriver(element)

    const { gesture } = fixture.componentInstance.binding

    fixture.detectChanges()
    expect(gesture.getDependencyGraph()?.nodes).toStrictEqual(['tap'])
    expect(gesture.getPluginOptions('tap')?.overrides?.tolerance).toBe(7)
    driver.tap()
    fixture.destroy()
    expect(gesture.getPlugins()).toBeUndefined()
    driver.tap()
    driver.destroy()
  }

  expect(onTap).toHaveBeenCalledTimes(2)
})

it('forwards the current input callback and template output during a press', () => {
  const initial = vi.fn<() => void>()
  const updated = vi.fn<() => void>()

  class Surface {
    readonly options = signal({
      onTap: initial,
      touchAction: 'none',
    })
    readonly handleTap = vi.fn<(event: unknown) => void>()
  }

  Component({
    imports: [OneTouchDirective],
    template:
      '<button [oneTouch]="options()" (oneTouchTap)="handleTap($event)"></button>',
  })(Surface)
  const fixture = TestBed.createComponent(Surface)

  fixture.detectChanges()
  const host: unknown = fixture.nativeElement

  assert(host instanceof HTMLElement)
  const button = host.querySelector('button')

  assert(button)
  const driver = createDOMDriver(button)

  expect(button.style.touchAction).toBe('none')
  driver.press()
  fixture.componentInstance.options.update(options => ({
    ...options,
    onTap: updated,
  }))
  fixture.detectChanges()
  driver.release()
  expect(initial).not.toHaveBeenCalled()
  expect(updated).toHaveBeenCalledOnce()
  expect(fixture.componentInstance.handleTap).toHaveBeenCalledOnce()
  expect(updated).toHaveBeenCalledWith(
    fixture.componentInstance.handleTap.mock.calls[0]?.[0],
  )
  fixture.destroy()
  driver.tap()
  expect(updated).toHaveBeenCalledOnce()
  expect(button.style.touchAction).not.toBe('none')
  driver.destroy()
})

it('exposes independent controls for bare attributes and detaches removed elements', () => {
  class Surface {
    readonly visible = signal(true)
    readonly tap = vi.fn<() => void>()
  }

  Component({
    imports: [OneTouchDirective],
    template: `
      @if (visible()) {
        <button oneTouch #surface="oneTouch" (oneTouchTap)="tap()"></button>
        <button (click)="surface.binding.gesture.disable()"></button>
        <button oneTouch (oneTouchTap)="tap()"></button>
      }
    `,
  })(Surface)
  const fixture = TestBed.createComponent(Surface)

  fixture.detectChanges()
  const host: unknown = fixture.nativeElement

  assert(host instanceof HTMLElement)
  const [first, disable, second] = Array.from(host.querySelectorAll('button'))

  assert(first)
  assert(disable)
  assert(second)
  const a = createDOMDriver(first)
  const b = createDOMDriver(second)

  a.tap()
  disable.click()
  a.tap()
  expect(fixture.componentInstance.tap).toHaveBeenCalledOnce()
  b.tap()
  expect(fixture.componentInstance.tap).toHaveBeenCalledTimes(2)
  fixture.componentInstance.visible.set(false)
  fixture.detectChanges()
  b.tap()
  expect(fixture.componentInstance.tap).toHaveBeenCalledTimes(2)
  a.destroy()
  b.destroy()
})

it('releases a default host binding destroyed during a press', () => {
  class Surface {
    readonly binding = injectGesture()
  }

  Component({
    template: '',
  })(Surface)
  const fixture = TestBed.createComponent(Surface)
  const host: unknown = fixture.nativeElement

  assert(host instanceof HTMLElement)
  const { gesture } = fixture.componentInstance.binding

  fixture.detectChanges()
  const driver = createDOMDriver(host)

  driver.press()
  expect(gesture.getState()).toBeDefined()
  fixture.destroy()
  driver.release()
  driver.press()
  expect(gesture.getState()).toBeUndefined()
  expect(gesture.getPlugins()).toBeUndefined()
  driver.destroy()
})

it('retains the directive output when its input is cleared', () => {
  const onTap = vi.fn<() => void>()

  class Surface {
    readonly options = signal<{ onTap: () => void } | null>({
      onTap,
    })
    readonly output = vi.fn<() => void>()
  }

  Component({
    imports: [OneTouchDirective],
    template:
      '<button [oneTouch]="options()" (oneTouchTap)="output()"></button>',
  })(Surface)
  const fixture = TestBed.createComponent(Surface)

  fixture.detectChanges()
  const host: unknown = fixture.nativeElement

  assert(host instanceof HTMLElement)
  const button = host.querySelector('button')

  assert(button)
  const driver = createDOMDriver(button)

  driver.tap()
  fixture.componentInstance.options.set(null)
  fixture.detectChanges()
  driver.tap()
  expect(onTap).toHaveBeenCalledOnce()
  expect(fixture.componentInstance.output).toHaveBeenCalledTimes(2)
  fixture.destroy()
  driver.destroy()
})

it('updates directive outputs and native policy when the preset changes', () => {
  class Surface {
    readonly names = signal<('tap' | 'pan')[]>(['tap'])
    readonly tap = vi.fn<() => void>()
  }

  Component({
    imports: [OneTouchDirective],
    template: `<button [oneTouch]="{only: names(), touchAction: 'compute'}" (oneTouchTap)="tap()"></button>`,
  })(Surface)
  const fixture = TestBed.createComponent(Surface)
  const host: unknown = fixture.nativeElement

  fixture.detectChanges()
  assert(host instanceof HTMLElement)
  const button = host.querySelector('button')

  assert(button)
  const driver = createDOMDriver(button)

  expect(button.style.touchAction).toBe('manipulation')
  driver.tap()
  fixture.componentInstance.names.set(['pan'])
  fixture.detectChanges()
  expect(button.style.touchAction).toBe('pinch-zoom')
  driver.tap()
  expect(fixture.componentInstance.tap).toHaveBeenCalledOnce()
  fixture.destroy()
  expect(button.style.touchAction).toBe('')
  driver.destroy()
})
