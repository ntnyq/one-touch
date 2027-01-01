import { Component, ElementRef, inject, LOCALE_ID, signal } from '@angular/core'
import { injectGesture } from 'one-touch/angular'

@Component({
  selector: 'pan-slider',
  host: {
    role: 'slider',
    tabindex: '0',
    '[attr.aria-label]': 'label',
    '[attr.aria-valuenow]': 'value()',
    '(keydown.arrowleft)': 'setValue(value() - 1)',
    '(keydown.arrowright)': 'setValue(value() + 1)',
  },
  template: `
    <strong>{{ value() }}%</strong>
    <div class="track">
      <div [style.width.%]="value()"></div>
    </div>
  `,
})
export class PanSlider {
  readonly label = inject(LOCALE_ID).startsWith('zh') ? '进度' : 'Progress'
  readonly value = signal(50)
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef)
  private start = 0

  readonly binding = injectGesture({
    touchAction: 'pan-y',
    onPanStart: () => this.beginDrag(),
    onPan: ({ movement }) => this.moveSlider(movement.x),
    onPanEnd: ({ movement }) => this.moveSlider(movement.x),
    onPanCancel: () => this.value.set(this.start),
  })

  private beginDrag() {
    this.start = this.value()
  }

  private moveSlider(dx: number) {
    const width = this.host.nativeElement.clientWidth

    this.setValue(this.start + (dx * 100) / width)
  }

  setValue(next: number) {
    this.value.set(Math.min(100, Math.max(0, Math.round(next))))
  }
}
