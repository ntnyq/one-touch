import { mkdirSync, writeFileSync } from 'node:fs'
import { exec, NonZeroExitError } from 'tinyexec'
import { getReleaseRisk } from './releaseRisk.ts'

/**
 * GitHub checks out the pushed tag before evaluating the candidate.
 */
const tag =
  process.env['GITHUB_REF_TYPE'] === 'tag'
    ? process.env['GITHUB_REF_NAME']
    : undefined
/**
 * Both the preview and the enforcing command use the same Git comparison.
 */
const plan = getReleaseRisk(process.cwd(), tag)
/**
 * Keep the release decision separate from historical device report results.
 */
const lines = [
  '## Release checks',
  '',
  '| Check | Decision |',
  '| --- | --- |',
  `| Baseline | ${plan.baseline ?? 'Unavailable (full checks required)'} |`,
  `| Risk | ${plan.risk} |`,
  `| Feed benchmarks | ${plan.benchmark ? 'required' : 'skipped'} |`,
  `| WeChat on iOS and Android | ${plan.devices ? 'required' : 'skipped'} |`,
  '',
]

for (const level of ['high', 'medium'] as const) {
  for (const path of plan[level]) {
    lines.push(`- **${level}** \`${path.replaceAll(/[`\r\n<>]/g, '')}\``)
  }
}

/**
 * Markdown for the terminal and the GitHub Actions job summary.
 */
const summary = `${lines.join('\n')}\n`

mkdirSync('.artifacts', {
  recursive: true,
})
writeFileSync('.artifacts/release-risk.md', summary)
writeFileSync(
  '.artifacts/release-risk.json',
  `${JSON.stringify(plan, null, 2)}\n`,
)
console.log(summary)

/**
 * Propagate failures from the same package scripts used by maintainers.
 * @param task - Required release check.
 */
async function runCheck(task: 'bench' | 'device:check') {
  await exec('pnpm', ['run', task], {
    nodeOptions: {
      stdio: 'inherit',
    },
    throwOnError: true,
  })
}

try {
  if (!process.argv.includes('--report')) {
    if (plan.benchmark) {
      await runCheck('bench')
    }

    if (plan.devices) {
      await runCheck('device:check')
    }
  }
} catch (error) {
  if (!(error instanceof NonZeroExitError)) {
    throw error
  }

  process.exitCode = error.exitCode
}
