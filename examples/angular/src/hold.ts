import { Component, inject, LOCALE_ID, signal } from '@angular/core'
import type { GestureBinding } from 'one-touch/angular'
import { injectPluginGesture } from 'one-touch/angular'
import { createLongPress } from 'one-touch/recognizers'

@Component({
  selector: 'button[holdCounter]',
  host: {
    class: 'dial hold',
    '(click)': '$event.detail === 0 && increment()',
  },
  template: `
    <strong aria-live="polite">{{ count() }}</strong>
    {{ label }}
  `,
})
export class HoldCounter {
  readonly label = inject(LOCALE_ID).startsWith('zh')
    ? '长按次数'
    : 'Long presses'
  readonly count = signal(0)
  readonly binding: GestureBinding<
    unknown,
    readonly [ReturnType<typeof createLongPress>],
    false
  > = injectPluginGesture({
    plugins: [createLongPress()],
    options: {
      longPress: {
        delay: 600,
      },
    },
    preventContextMenu: true,
    touchAction: 'none',
    onLongPress: () => this.increment(),
  })

  increment() {
    this.count.update(n => n + 1)
  }
}
