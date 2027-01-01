import { Component, inject, LOCALE_ID, signal } from '@angular/core'
import { OneTouchDirective } from 'one-touch/angular'

@Component({
  selector: 'tap-counter',
  imports: [OneTouchDirective],
  template: `
    <button
      class="dial"
      [oneTouch]="options"
      (oneTouchTap)="increment()"
      (click)="$event.detail === 0 && increment()"
    >
      <strong aria-live="polite">{{ count() }}</strong>
      {{ label }}
    </button>
  `,
})
export class TapCounter {
  readonly label = inject(LOCALE_ID).startsWith('zh') ? '点击次数' : 'Taps'
  readonly count = signal(0)
  readonly options = {
    touchAction: 'manipulation',
  }

  increment() {
    this.count.update(n => n + 1)
  }
}
