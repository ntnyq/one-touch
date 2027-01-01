import assert from 'node:assert/strict'
import { readFileSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { createRequire, stripTypeScriptTypes } from 'node:module'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { runInNewContext } from 'node:vm'
import { parentPort, workerData } from 'node:worker_threads'
import { transformFileSync } from '@babel/core'
import type { getDistance } from 'one-touch/math'
/* oxlint-disable no-underscore-dangle -- Worklets compiler metadata uses double underscores. */
import type { createReanimatedAdapter as adapter } from 'one-touch/react-native-reanimated'
import type { Frame, collect } from './metrics.ts'

const plugin = createRequire(import.meta.url).resolve(
  'react-native-worklets/plugin',
)
const directory = mkdtempSync(join(tmpdir(), 'one-touch-native-'))

async function compile(name: string): Promise<Record<string, unknown>> {
  assert.ok(typeof process.argv[2] === 'string')
  const entry =
    name === 'metrics'
      ? join(directory, 'probe.js')
      : join(process.argv[2], name, 'dist/index.js')
  const result = transformFileSync(entry, {
    babelrc: false,
    configFile: false,
    plugins: [plugin],
  })
  const code = result?.code

  assert.ok(typeof code === 'string')
  const file = join(directory, `${name}.mjs`)

  writeFileSync(file, code.replaceAll('@one-touch/physics', './physics.mjs'))

  const exports: unknown = await import(pathToFileURL(file).href)

  assert.ok(isRecord(exports))

  return exports
}

const host = new Set<unknown>()

function makeMutable(value: number) {
  const shared = {
    value,
  }

  host.add(shared)

  return shared
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object'
}

function isFactory(value: unknown): value is Factory {
  return typeof value === 'function'
}

function isDistance(value: unknown): value is typeof getDistance {
  return typeof value === 'function'
}

// Reconstruct the serialized closure so the test cannot call an ordinary JS helper.
function restore(value: unknown): unknown {
  if (host.has(value)) {
    return value
  }

  if (typeof value === 'function') {
    assert.ok(
      '__workletHash' in value && '__closure' in value && '__initData' in value,
      value.name,
    )
    const data = value.__initData

    assert.ok(isRecord(data) && typeof data['code'] === 'string')
    const fn: unknown = runInNewContext(`(${data['code']})`)

    assert.ok(typeof fn === 'function')

    return fn.bind({
      __closure: restore(value.__closure),
    })
  }

  if (Array.isArray(value)) {
    return value.map(restore)
  }

  if (isRecord(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, restore(item)]),
    )
  }

  return value
}

function restoreCallback<T extends (...args: never[]) => unknown>(
  callback: T,
): T

function restoreCallback(callback: unknown) {
  const result = restore(callback)

  assert.ok(typeof result === 'function')

  return result
}

type Builders = Parameters<Factory>[0]['Gesture']
type Payload<Key extends keyof Builders> = Parameters<
  Parameters<ReturnType<Builders[Key]>['onUpdate']>[0]
>[0]

class Driver<Sample> {
  start!: () => void
  update!: (event: Sample) => void
  finish!: (event: Sample, success: boolean) => void
  runOnJS(enabled: boolean) {
    assert.equal(enabled, false)
  }
  onStart(fn: () => void) {
    this.start = restoreCallback(fn)
  }
  onUpdate(fn: (event: Sample) => void) {
    this.update = restoreCallback(fn)
  }
  onFinalize(fn: (event: Sample, success: boolean) => void) {
    this.finish = restoreCallback(fn)
  }
}

const cancelAnimation = () => {}
const withSpring = (target: number) => target
const withDecay = (options: { velocity: number }) => options.velocity

type Factory = typeof adapter

function setup(createReanimatedAdapter: Factory) {
  for (const fn of [cancelAnimation, withSpring, withDecay]) {
    host.add(fn)
  }

  return createReanimatedAdapter({
    Gesture: {
      Pan: () => new Driver<Payload<'Pan'>>(),
      Pinch: () => new Driver<Payload<'Pinch'>>(),
      Rotation: () => new Driver<Payload<'Rotation'>>(),
    },
    makeMutable,
    cancelAnimation,
    withSpring,
    withDecay,
    isWorkletFunction: fn => typeof fn === 'function' && '__workletHash' in fn,
  })
}

function exercise(native: ReturnType<typeof setup>) {
  const position = makeMutable(1)
  const limits = {
    position,
    min: 0.5,
    max: 4,
  }
  const pan = native.pan({
    x: {
      ...limits,
      overscroll: 1,
      snapPoints: [1, 3],
    },
  })

  pan.start()
  pan.update({
    translationX: 6,
    translationY: 0,
    velocityX: 0,
    velocityY: 0,
  })
  assert.ok(position.value > 4 && position.value < 5)
  pan.finish(
    {
      translationX: 2.1,
      translationY: 0,
      velocityY: 0,
      velocityX: 2,
    },
    true,
  )
  assert.equal(position.value, 3)
  const pinch = native.pinch({
    ...limits,
    decay: true,
  })

  pinch.start()
  pinch.update({
    scale: 0.5,
    velocity: 0,
  })
  assert.equal(position.value, 1.5)
  pinch.finish(
    {
      scale: 0.5,
      velocity: 1.2,
    },
    true,
  )
  assert.equal(position.value, 3 * 1.2)
  checkRotation(native, limits)
}

function checkRotation(
  native: ReturnType<typeof setup>,
  limits: { min: number; max: number; position: { value: number } },
) {
  const { position } = limits
  const rotation = native.rotation(limits)

  rotation.start()
  rotation.update({
    rotation: -1,
    velocity: 0,
  })
  assert.equal(position.value, 3 * 1.2 - 1)
  rotation.finish(
    {
      rotation: 0,
      velocity: 0,
    },
    false,
  )
  assert.equal(position.value, 3 * 1.2)
}

function isCollector(value: unknown): value is typeof collect {
  return typeof value === 'function'
}

async function trace(native: ReturnType<typeof setup>) {
  const file = new URL('./metrics.ts', import.meta.url)

  writeFileSync(
    join(directory, 'probe.js'),
    stripTypeScriptTypes(readFileSync(file, 'utf8')),
  )
  const metrics = await compile('metrics')
  const sample = restore(metrics['collect'])

  assert.ok(isCollector(sample))
  const frames: Frame[] = []
  const position = makeMutable(0)
  const drag = native.pan({
    x: {
      position,
      min: 0,
      max: 200,
    },
  })
  const gate: unknown = workerData

  if (parentPort) {
    assert.ok(gate instanceof Int32Array)
    parentPort.postMessage('ready', [])
    Atomics.wait(gate, 0, 0, 5000)
    assert.equal(Atomics.load(gate, 0), 1)
  }

  drag.start()
  let requests = 0

  for (let i = 0; i <= 240; i++) {
    const timestamp = (i * 1000) / 60

    drag.update({
      translationX: i,
      velocityX: 60,
      translationY: 0,
      velocityY: 0,
    })
    const action: ReturnType<typeof collect> = sample(
      frames,
      {
        timestamp,
        wall: timestamp,
        x: position.value,
      },
      true,
    )

    if (action === 'block') {
      requests++
    }

    assert.equal(action === 'finish', i === 240)
  }

  assert.equal(frames[90]?.x, 90)
  assert.equal(frames[240]?.x, 200)
  assert.equal(requests, 1)

  if (gate instanceof Int32Array) {
    Atomics.store(gate, 0, 2)
    Atomics.notify(gate, 0)
  }
}

try {
  await compile('physics')
  const math = await compile('math')

  for (const name of [
    'getAngle',
    'getCenter',
    'composeTransform',
    'containsPoint',
    'getIntersectionArea',
  ]) {
    assert.equal(typeof restore(math[name]), 'function')
  }

  const distance = restore(math['getDistance'])

  assert.ok(isDistance(distance))
  assert.equal(
    distance(
      {
        x: 0,
        y: 0,
      },
      {
        x: 3,
        y: 4,
      },
    ),
    5,
  )
  const { createReanimatedAdapter } = await compile('react-native-reanimated')

  assert.ok(isFactory(createReanimatedAdapter))
  const native = setup(createReanimatedAdapter)

  exercise(native)
  await trace(native)
} finally {
  rmSync(directory, {
    recursive: true,
    force: true,
  })
}
