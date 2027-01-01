/// <reference types="vite/client" />
import { VERSION } from '@angular/compiler'
import { Component, computed, LOCALE_ID, signal } from '@angular/core'
import { bootstrapApplication } from '@angular/platform-browser'
import hljs from 'highlight.js/lib/core'
import typescript from 'highlight.js/lib/languages/typescript'
import logo from '../../../docs/public/logo.svg'
import { HoldCounter } from './hold.ts'
import { PanSlider } from './pan.ts'
import { TapCounter } from './tap.ts'

hljs.registerLanguage('typescript', typescript)
const sources = import.meta.glob<string>(
  ['./tap.ts', './pan.ts', './hold.ts'],
  {
    eager: true,
    query: '?raw',
    import: 'default',
  },
)

const examples = [
  {
    api: 'OneTouchDirective',
    title: '点击计数',
    hint: '点击圆形按钮，每次点击计数加一。',
    file: 'tap.ts',
  },
  {
    api: 'injectGesture',
    title: '拖动调节',
    hint: '左右拖动滑块，或使用左右方向键调节进度。',
    file: 'pan.ts',
  },
  {
    api: 'injectPluginGesture',
    title: '长按识别',
    hint: '按住圆形按钮 600 毫秒。提前松开不会计数。',
    file: 'hold.ts',
  },
] as const

@Component({
  selector: 'gesture-demo',
  imports: [TapCounter, PanSlider, HoldCounter],
  template: `
    <header>
      <img
        [src]="logo"
        alt=""
        width="36"
        height="36"
      />OneTouch <span>Angular {{ version }}</span>
    </header>
    <main>
      <h1>Angular 手势示例</h1>
      <nav aria-label="选择示例">
        @for (item of examples; track item.api) {
          <button
            [attr.aria-pressed]="item === selected()"
            (click)="selected.set(item); panel.scrollTo(0, 0)"
          >
            {{ item.api }}
          </button>
        }
      </nav>
      <section>
        <article>
          <div class="bar">
            <h2>{{ selected().title }}</h2>
          </div>
          <div class="stage gesture-surface">
            @switch (selected().file) {
              @case ('tap.ts') {
                <tap-counter #counter />
                <button
                  class="reset"
                  (click)="counter.count.set(0)"
                >
                  ↺ 重置
                </button>
              }
              @case ('pan.ts') {
                <pan-slider #slider />
                <button
                  class="reset"
                  (click)="slider.value.set(50)"
                >
                  ↺ 重置
                </button>
              }
              @case ('hold.ts') {
                <button
                  holdCounter
                  #counter
                ></button>
                <button
                  class="reset"
                  (click)="counter.count.set(0)"
                >
                  ↺ 重置
                </button>
              }
            }
          </div>
          <p>{{ selected().hint }}</p>
        </article>
        <aside>
          <div class="bar"><span>{{ selected().file }}</span>TypeScript</div>
          <pre
            #panel
            tabindex="0"
            aria-label="组件源码"
          ><code [innerHTML]="code()"></code></pre>
        </aside>
      </section>
    </main>
  `,
})
class GestureDemo {
  readonly examples = examples
  readonly logo = logo
  readonly version = VERSION.full
  readonly selected = signal<(typeof examples)[number]>(examples[0])
  readonly code = computed(
    () =>
      hljs.highlight(sources[`./${this.selected().file}`] ?? '', {
        language: 'typescript',
      }).value,
  )
}

await bootstrapApplication(GestureDemo, {
  providers: [
    {
      provide: LOCALE_ID,
      useValue: document.documentElement.lang,
    },
  ],
})
