import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { collectInput, generateReport } from './deviceReport.ts'
import { computeWechatBuildId } from './wechatBuildId.ts'

const root = 'verification/wechat'
const output = '.artifacts/wechat'
const [action, ...args] = process.argv.slice(2)
const build = computeWechatBuildId()

if (action === 'collect') {
  const destination = collectInput(root, args, build)

  console.log(`Saved ${destination}`)
} else {
  assert.ok(action === 'check' || action === 'report')
}

const { markdown, ...report } = generateReport(root, build)

mkdirSync(output, {
  recursive: true,
})
writeFileSync(`${output}/report.json`, `${JSON.stringify(report, null, 2)}\n`)
writeFileSync(`${output}/report.md`, markdown)
console.log(markdown)

if (action === 'check' && !report.hasPassed) {
  process.exitCode = 1
}
