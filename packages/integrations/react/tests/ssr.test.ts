import { createElement } from 'react'
import { renderToString } from 'react-dom/server'
import { expect, it } from 'vitest'
import { useGesture } from '../src/index.ts'

function Surface() {
  const { ref } = useGesture({
    plugins: [
      {
        protocol: 1,
        name: 'server',
        events: [],
        setup() {
          throw new Error('setup during SSR')
        },
      },
    ],
  })

  return createElement('main', {
    ref,
  })
}

it('renders on the server without installing plugins', () => {
  expect(renderToString(createElement(Surface))).toBe('<main></main>')
})
