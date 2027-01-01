import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { compareDeviceLogs } from './device.ts'

const [baseline, candidate] = process.argv.slice(2)

assert.ok(
  baseline !== undefined && candidate !== undefined,
  'Usage: pnpm run bench:wechat baseline.jsonl candidate.jsonl',
)
const { environment, results } = compareDeviceLogs(
  readFileSync(baseline, 'utf8'),
  readFileSync(candidate, 'utf8'),
)

console.log(environment)
console.table(results)
