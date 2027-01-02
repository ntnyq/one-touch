import { expect, it } from 'vitest'
import { createGestureGroup } from '../../src/components/group.ts'
import { engine, mount, point } from '../surface.ts'

function fixture() {
  const group = createGestureGroup(engine.exports)
  const host = {}
  const link = group.relations['./transform']

  function add(id: string, pan = false) {
    const child = mount(pan ? 'pan' : 'transform', 'wxs')

    child.data.gestureId = id
    child.refresh()
    const member = Object.assign(child.host, child.methods)

    link.linked.call(host, member)

    return {
      child,
      member,
      remove: () => link.unlinked.call(host, member),
    }
  }

  const frames = [
    {
      type: 'touchstart',
      timeStamp: 0,
      touches: [point(0)],
      changedTouches: [point(0)],
    },
    {
      type: 'touchmove',
      timeStamp: 20,
      touches: [point(40)],
      changedTouches: [point(40)],
    },
    {
      type: 'touchend',
      timeStamp: 30,
      touches: [],
      changedTouches: [point(40)],
    },
  ]

  return {
    add,
    scenario() {
      return group.methods.replayScenario.call(host, [
        {
          type: 'touch',
          frames,
        },
        {
          type: 'command',
          target: 'photo',
          name: 'reset',
        },
        {
          type: 'wait',
          duration: 200,
        },
      ])
    },
    replay: (input = frames) => group.methods.replay.call(host, input),
    frames,
    run(member: ReturnType<typeof add>['member'], afterMove?: () => void) {
      for (const frame of frames) {
        group.methods.routeTouch.call(host, member, frame)

        if (frame.type === 'touchmove') {
          afterMove?.()
        }
      }
    },
  }
}

it('routes only overflow to the carousel in live and detached group streams', () => {
  const group = fixture()
  const { add, replay } = group
  const photo = add('photo')
  const carousel = add('carousel', true)

  Object.assign(photo.child.data, {
    handoff: true,
    maxX: 15,
    priority: 2,
  })
  Object.assign(carousel.child.data, {
    waitFor: ['photo'],
    axis: 'x',
  })
  const samples = group.scenario()

  expect(samples[2]?.views).toMatchObject({
    photo: {
      x: 15,
    },
    carousel: {
      x: 25,
    },
  })
  expect(samples.at(-1)?.views).toMatchObject({
    photo: {
      x: 0,
    },
    carousel: {
      x: 25,
    },
  })
  const trace = replay()

  expect(trace.at(-1)?.views).toMatchObject({
    photo: {
      x: 15,
    },
    carousel: {
      x: 25,
    },
  })
  expect(photo.child.events).not.toHaveBeenCalled()
  group.run(photo.member)
  expect(photo.child.data.view.x).toBe(15)
  expect(carousel.child.data.view.x).toBe(25)
  expect(photo.member.getState().active).toBe(false)
})

it('resolves priority, simultaneous recognition, blocks and lifetime changes per group', () => {
  const { add, replay } = fixture()
  const a = add('a')
  const b = add('b')

  b.child.data.priority = 2
  expect(replay()[1]?.accepted).toStrictEqual(['b'])
  a.child.data.simultaneousWith = ['b']
  expect(replay()[1]?.accepted).toStrictEqual(['b', 'a'])
  b.child.data.blocks = ['a']
  expect(replay()[1]?.accepted).toStrictEqual(['b'])
  b.child.data.disabled = true
  expect(replay()[1]?.accepted).toStrictEqual(['a'])
  b.remove()
  expect(replay()[1]?.accepted).toStrictEqual(['a'])
  expect(fixture().replay()[1]?.accepted).toStrictEqual([])
  add('a')
  expect(replay).toThrow(/Duplicate/)
})

it('rejects cycles and allows a dependent to use the original distance after rejection', () => {
  const { add, replay } = fixture()
  const a = add('a', true)
  const b = add('b', true)

  a.child.data.waitFor = ['b']
  b.child.data.waitFor = ['a']
  expect(replay).toThrow(/Circular/)
  b.child.data.waitFor = []
  b.child.data.direction = 'left'
  expect(replay().at(-1)?.views).toMatchObject({
    a: {
      x: 40,
    },
  })
})

it('retains double-tap history across grouped contacts and resets after a command', () => {
  const group = createGestureGroup(engine.exports)
  const host = {}
  const photo = mount('transform', 'js')
  const member = Object.assign(photo.host, photo.methods)

  Object.assign(photo.data, {
    gestureId: 'photo',
    doubleTapScale: 3,
  })
  photo.refresh()
  group.relations['./transform'].linked.call(host, member)

  function tap(timeStamp: number) {
    group.methods.routeTouch.call(host, member, {
      type: 'touchstart',
      timeStamp,
      touches: [point(10)],
      changedTouches: [point(10)],
    })
    group.methods.routeTouch.call(host, member, {
      type: 'touchend',
      timeStamp,
      touches: [],
      changedTouches: [point(10)],
    })
  }

  tap(10)
  tap(100)
  expect(photo.data.view.scale).toBe(3)
  tap(200)
  member.reset()
  tap(300)
  expect(photo.data.view.scale).toBe(1)
})

it('cancels an active peer when the input source unmounts', () => {
  const group = createGestureGroup(engine.exports)
  const host = {}
  const a = mount('transform', 'js')
  const b = mount('pan', 'js')
  const source = Object.assign(a.host, a.methods)
  const peer = Object.assign(b.host, b.methods)
  const relation = group.relations['./transform']

  a.data.gestureId = 'photo'
  b.data.gestureId = 'carousel'
  b.data.priority = 2
  relation.linked.call(host, source)
  relation.linked.call(host, peer)
  group.methods.routeTouch.call(host, source, {
    type: 'touchstart',
    touches: [point(0)],
    changedTouches: [],
    timeStamp: 1,
  })
  group.methods.routeTouch.call(host, source, {
    type: 'touchmove',
    touches: [point(20)],
    changedTouches: [],
    timeStamp: 21,
  })
  expect(peer.getState().active).toBe(true)
  relation.unlinked.call(host, source)
  expect(peer.getState().active).toBe(false)
  expect(b.data.view.x).toBe(0)
})

it('reconsiders failed members between gestures in a single replay', () => {
  const { add, replay, frames } = fixture()
  const left = add('left', true)
  const right = add('right', true)

  left.child.data.direction = 'left'
  right.child.data.direction = 'right'
  const reverse = frames.map(frame => ({
    ...frame,
    timeStamp: frame.timeStamp + 100,
    touches: frame.touches.map(p => point(-p.clientX)),
    changedTouches: frame.changedTouches.map(p => point(-p.clientX)),
  }))
  const trace = replay([...frames, ...reverse])

  expect(trace[2]?.accepted).toStrictEqual(['right'])
  expect(trace[3]?.accepted).toStrictEqual([])
  expect(trace.at(-1)?.accepted).toStrictEqual(['left'])
  expect(trace.at(-1)?.views['left']?.x).toBe(-40)
})

it('cancels transferred motion when the owner leaves the group mid-drag', () => {
  const group = fixture()
  const { add } = group
  const owner = add('photo')
  const peer = add('carousel', true)

  Object.assign(owner.child.data, {
    handoff: true,
    maxX: 15,
    priority: 2,
  })
  Object.assign(peer.child.data, {
    waitFor: ['photo'],
    axis: 'x',
  })
  group.run(peer.member, () => {
    expect(peer.member.getState().active).toBe(true)
    expect(peer.member.getTransform().x).toBe(25)
    owner.remove()
  })
  expect(peer.member.getState().active).toBe(false)
  expect(peer.member.getTransform().x).toBe(0)
})

it('routes JS touches to the current group and resumes local input after unlinking', () => {
  const { host, data, send, events, refresh, detach } = mount('pan', 'js')
  const routed: string[] = []
  const relations = [
    {
      routeTouch(source: unknown, event: { type: string }) {
        expect(source).toBe(host)
        routed.push(event.type)
      },
    },
  ]

  Object.assign(host, {
    getRelationNodes: () => relations,
  })
  data.gestureId = 'photo'
  refresh()
  send('touchstart', 0, [point(0)])
  send('touchend', 20, [], [point(30)])
  expect(routed).toStrictEqual(['touchstart', 'touchend'])
  expect(events).not.toHaveBeenCalled()
  expect(data.view.x).toBe(0)
  relations.pop()
  send('touchstart', 30, [point(0)])
  send('touchend', 50, [], [point(30)])
  expect(data.view.x).toBe(30)
  detach()
})

it('cancels the active peer after the source revision changes and rejects other sources mid-stream', () => {
  const group = createGestureGroup(engine.exports)
  const host = {}
  const source = mount('transform', 'js')
  const peer = mount('pan', 'js')
  const first = Object.assign(source.host, source.methods)
  const second = Object.assign(peer.host, peer.methods)

  source.data.gestureId = 'photo'
  peer.data.gestureId = 'list'
  peer.data.priority = 2
  const relation = group.relations['./transform']

  relation.linked.call(host, first)
  relation.linked.call(host, second)

  function route(
    member: typeof first,
    type: string,
    timeStamp: number,
    x: number,
  ) {
    group.methods.routeTouch.call(host, member, {
      type,
      timeStamp,
      touches: [point(x)],
      changedTouches: [point(x)],
    })
  }

  route(first, 'touchstart', 0, 0)
  route(first, 'touchmove', 10, 30)
  expect(second.getState().active).toBe(true)
  route(second, 'touchmove', 15, 90)
  expect(second.getTransform().x).toBe(30)
  first.reset()
  route(first, 'touchmove', 20, 50)
  expect(second.getState().active).toBe(false)
  expect(second.getTransform().x).toBe(0)
  route(second, 'touchstart', 30, 0)
  route(second, 'touchmove', 40, 20)
  expect(second.getTransform().x).toBe(20)
  group.lifetimes.detached.call(host)
  source.detach()
  peer.detach()
})
