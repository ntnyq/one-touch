import { it, expect } from 'vitest'
import { createSSRApp, h, withDirectives } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { useGesture, usePluginGesture, vGesture } from '../src/index.ts'

it('renders a directive and composable without creating a session on the server', async () => {
  const app = createSSRApp({
    setup() {
      usePluginGesture({
        plugins: [],
        target() {
          throw new Error('SSR plugin target')
        },
      })
      useGesture({
        target() {
          throw new Error('SSR target')
        },
        plugins: [
          {
            protocol: 1,
            name: 'server',
            events: [],
            setup() {
              throw new Error('SSR setup')
            },
          },
        ],
      })

      return () => withDirectives(h('div'), [[vGesture, {}]])
    },
  })

  expect(await renderToString(app)).toBe('<div></div>')
})
