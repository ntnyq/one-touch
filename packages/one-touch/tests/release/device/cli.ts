import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { computeWechatBuildId } from '../../../../../scripts/wechatBuildId.ts'
import { collectSamplesFromCli, generateDeviceReport } from './report.ts'

const root = 'verification/wechat'
const output = '.artifacts/wechat'
const [action, ...args] = process.argv.slice(2)
const build = computeWechatBuildId()

if (action === 'collect') {
  const destination = collectSamplesFromCli(root, args, build)

  console.log(`Saved ${destination}`)
} else {
  assert.ok(action === 'check' || action === 'report')
}

const { markdown, ...report } = generateDeviceReport(root, build)

mkdirSync(output, {
  recursive: true,
})
writeFileSync(`${output}/report.json`, `${JSON.stringify(report, null, 2)}\n`)
writeFileSync(`${output}/report.md`, markdown)
console.log(markdown)

if (action === 'check' && !report.hasPassed) {
  process.exitCode = 1
}
