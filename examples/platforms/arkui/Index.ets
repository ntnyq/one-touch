import { forwardTouch } from './input'
import type { Surface } from './gesture.js'
import { createSurface } from './gesture.js'

@Entry
@Component
struct Index {
  @State label: string = 'Ready'
  private surface?: Surface

  aboutToAppear(): void {
    this.surface = createSurface((phase: string, x: number, y: number) => {
      this.label = phase + ' ' + x.toFixed(2) + ', ' + y.toFixed(2)
    })
  }

  onPageHide(): void {
    this.surface?.cancel()
  }

  aboutToDisappear(): void {
    this.surface?.destroy()
    this.surface = undefined
  }

  build() {
    Column() {
      Text(this.label)
    }
    .width('100%')
    .height('100%')
    .onTouch((event: TouchEvent) => {
      if (this.surface) {
        forwardTouch(this.surface, event)
      }
    })
  }
}
