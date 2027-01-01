// oxlint-disable-next-line import/no-unassigned-import -- Register the JIT compiler before loading the example components.
import '@angular/compiler'
import { LOCALE_ID } from '@angular/core'
import type { ComponentRef } from '@angular/core'
import { createApplication } from '@angular/platform-browser'
import { HoldCounter } from './hold.ts'
import { PanSlider } from './pan.ts'
import { TapCounter } from './tap.ts'

const components = {
  tap: {
    tag: 'tap-counter',
    component: TapCounter,
  },
  pan: {
    tag: 'pan-slider',
    component: PanSlider,
  },
  hold: {
    tag: 'button',
    component: HoldCounter,
  },
} as const

export async function createAngularPreview(host: HTMLElement, locale: string) {
  const app = await createApplication({
    providers: [
      {
        provide: LOCALE_ID,
        useValue: locale,
      },
    ],
  })
  let active: ComponentRef<unknown> | undefined

  function show(scene: keyof typeof components) {
    active?.destroy()
    const { tag, component } = components[scene]
    const element = document.createElement(tag)

    host.replaceChildren(element)
    active = app.bootstrap<unknown>(component, element)
  }

  return {
    show,
    destroy: () => app.destroy(),
  }
}
