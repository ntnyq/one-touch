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

it('requires dominant inward motion on the bottom edge and cancels only once on interruption', () => {
  const tester = createPluginTester(
    createEdgePan({
      edge: 'bottom',
      boundary: 100,
      inset: 10,
      threshold: 5,
    }),
  )

  tester.press({
    x: 0,
    y: 100,
  })
  tester.move({
    x: 5,
    y: 95,
  })
  expect(tester.events).toStrictEqual([])
  tester.move({
    x: 4,
    y: 95,
  })
  tester.press({
    id: 2,
    x: 5,
    y: 95,
  })
  tester.release(2)
  tester.move({
    x: 4,
    y: 70,
  })
  tester.release()
  expect(tester.events.map(event => event.name)).toStrictEqual([
    'edgePanStart',
    'edgePan',
    'edgePanCancel',
  ])
  tester.destroy()
})

it('rejects a second finger before edge activation until all contacts lift', () => {
  const tester = createPluginTester(
    createEdgePan({
      threshold: 5,
    }),
  )

  tester.press()
  tester.press({
    id: 2,
  })
  tester.release(2)
  tester.move({
    x: 30,
  })
  tester.release()
  expect(tester.events).toStrictEqual([])
  tester.press()
  tester.move({
    x: 5,
  })
  tester.release()
  expect(tester.events.map(event => event.name)).toStrictEqual([
    'edgePanStart',
    'edgePan',
    'edgePanEnd',
  ])
  tester.destroy()
})
