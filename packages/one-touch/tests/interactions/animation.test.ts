import { expect, it, vi } from 'vitest'
import {
  animate,
  createAnimationController,
  createTimeline,
  delay,
  sequence,
} from '../../src/animation.ts'
import { snapToAngles } from '../../src/constraints.ts'
import { createTween, createSpring2D } from '../../src/physics.ts'

function stubFrames() {
  const cancel = vi.fn<(id: number) => void>()
  let tick: (time: number) => void = vi.fn<(time: number) => void>()

  vi.stubGlobal('requestAnimationFrame', (callback: (time: number) => void) => {
    tick = callback

    return 1
  })
  vi.stubGlobal('cancelAnimationFrame', cancel)

  return {
    cancel,
    tick: (time: number) => tick(time),
  }
}

it('renders a snapped tween through the default browser scheduler', () => {
  const { tick } = stubFrames()

  try {
    const values: number[] = []
    const snap = snapToAngles([90], 5)
    const tween = createTween(400, 448, {
      duration: 20,
    })
    const player = createAnimationController(
      sequence(
        delay(5),
        createTimeline(tween, state => values.push(snap(state.value))),
      ),
    )

    player.play()
    tick(100)
    tick(105)
    tick(115)
    tick(125)
    expect(values).toStrictEqual([400, 424, 450])
    expect(player.getStatus()).toBe('completed')
  } finally {
    vi.unstubAllGlobals()
  }
})

it('forwards both spring coordinates and cancels the pending browser frame', () => {
  const { cancel, tick } = stubFrames()

  try {
    const spring = createSpring2D(
      {
        x: 1,
        y: 2,
      },
      {
        x: 3,
        y: 4,
      },
    )
    const values: number[] = []
    const player = animate(spring, {
      onUpdate: ({ value }) => values.push(value.x, value.y),
    })

    tick(0)
    player.cancel()
    tick(100)
    expect(values).toStrictEqual([1, 2])
    expect(cancel).toHaveBeenCalledWith(1)
  } finally {
    vi.unstubAllGlobals()
  }
})
