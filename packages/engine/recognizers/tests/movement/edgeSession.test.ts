import { createPluginTester } from '@one-touch/test-utils'
import { expect, it } from 'vitest'
import { createEdgePan, createEdgeSwipe } from '../../src/index.ts'

it('keeps an outside start excluded even after entering the edge band', () => {
  const tester = createPluginTester(
    createEdgePan({
      inset: 10,
      threshold: 5,
    }),
  )

  tester.press({
    x: 11,
  })
  tester.move({
    x: 0,
  })
  tester.move({
    x: 30,
  })
  tester.release()
  expect(tester.events).toStrictEqual([])
  tester.press({
    x: 10,
  })
  tester.move({
    x: 30,
  })
  tester.cancel()
  expect(tester.events.map(event => event.name)).toStrictEqual([
    'edgePanStart',
    'edgePan',
    'edgePanCancel',
  ])
  tester.destroy()
})

it('rejects additional contacts and recognizes the next uninterrupted stroke', () => {
  const tester = createPluginTester(
    createEdgeSwipe({
      distance: 10,
      velocity: 0,
    }),
  )

  tester.press({
    id: 1,
    x: 0,
  })
  tester.press({
    id: 2,
    x: 1,
  })
  tester.release(2)
  tester.advance(20)
  tester.move({
    id: 1,
    x: 50,
  })
  tester.release(1)
  expect(tester.events).toStrictEqual([])
  tester.press({
    x: 0,
  })
  tester.advance(20)
  tester.move({
    x: 50,
  })
  tester.release()
  expect(tester.events.map(event => event.name)).toStrictEqual(['edgeSwipe'])
  tester.destroy()
})
