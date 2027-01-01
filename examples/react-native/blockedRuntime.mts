import assert from 'node:assert/strict'
import { once } from 'node:events'
import { Worker } from 'node:worker_threads'

// Keep the host event loop blocked until the isolated worklets finish a synthetic trace.
const gate = new Int32Array(new SharedArrayBuffer(Int32Array.BYTES_PER_ELEMENT))
const worker = new Worker(new URL('./checkWorklets.mts', import.meta.url), {
  argv: process.argv.slice(2),
  workerData: gate,
})

try {
  await once(worker, 'message')
  Atomics.store(gate, 0, 1)
  Atomics.notify(gate, 0)
  const status = Atomics.wait(gate, 0, 1, 5000)

  assert.notEqual(status, 'timed-out')
  assert.equal(Atomics.load(gate, 0), 2)
  const code: unknown = (await once(worker, 'exit'))[0]

  assert.equal(code, 0)
} finally {
  await worker.terminate()
}
