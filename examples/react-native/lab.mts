import { appendFileSync } from 'node:fs'
import { archive, loadReport, pin, record, reports } from './archive.mts'
import { charts } from './charts.mts'
import { demo } from './demo.mts'
import { analyze, evaluate } from './history.ts'

function summary(result: ReturnType<typeof evaluate>) {
  const lines = [
    `## React Native · ${result.status}`,
    '',
    '| Reference | Status | Calibration batches | Regressions |',
    '| --- | --- | ---: | --- |',
  ]

  for (const item of result.results) {
    const name = item.name.replaceAll(/[^a-zA-Z0-9_-]/g, '_')
    const failures = (item.comparison?.changes ?? [])
      .filter(change => change.bad)
      .map(change => change.metric)
      .join(', ')

    lines.push(
      `| ${name} | ${item.comparison?.status ?? 'inconclusive'} | ${item.calibration.count} | ${failures || '—'} |`,
    )
  }

  if (result.issues.length) {
    lines.push('', `${result.issues.length} input issues. See the JSON report.`)
  }

  return `${lines.join('\n')}\n`
}

function check(root: string, dir: string) {
  const { refs, history, limits } = archive(root)
  const result = evaluate(
    refs,
    history,
    reports(dir).map(item => item.batch),
    limits,
  )
  const file = process.env['GITHUB_STEP_SUMMARY']

  if (file !== undefined) {
    appendFileSync(file, summary(result))
  }

  if (result.status === 'regression') {
    process.exitCode = 1
  }

  if (result.status === 'inconclusive') {
    process.exitCode = 2
  }

  return result
}

function usage(): never {
  throw new Error(
    'Usage: demo DIR | record DIR FILE... | pin DIR NAME FILE [--replace] | trend DIR | chart DIR | check DIR CANDIDATES',
  )
}

function savePin(root: string, args: string[]) {
  const [name, file, option] = args

  if (
    name === undefined
    || file === undefined
    || args.length > 3
    || (option !== undefined && option !== '--replace')
  ) {
    usage()
  }

  return {
    baseline: pin(root, name, loadReport(file), option === '--replace'),
  }
}

function main([command = '', root, ...rest]: string[]) {
  if (root === undefined) {
    usage()
  }

  if (['trend', 'chart', 'demo'].includes(command) && rest.length) {
    usage()
  }

  return execute(command, root, rest)
}

function singlePath(paths: string[]) {
  if (paths.length !== 1) {
    usage()
  }

  return paths[0] ?? usage()
}

function execute(command: string, root: string, rest: string[]) {
  switch (command) {
    case 'demo':
      return demo(root)
    case 'chart':
    case 'trend': {
      const { refs, history, limits } = archive(root)

      const historyReports = refs.map(ref => analyze(ref, history, limits))

      return command === 'chart' ? charts(historyReports) : historyReports
    }
    case 'check':
      return check(root, singlePath(rest))
    case 'record':
      if (!rest.length) {
        usage()
      }

      return rest.map(loadReport).map(batch => record(root, batch))
    case 'pin':
      return savePin(root, rest)
    default:
      return usage()
  }
}

try {
  const output = main(process.argv.slice(2))

  console.log(
    typeof output === 'string' ? output : JSON.stringify(output, null, 2),
  )
} catch (error) {
  console.log(
    JSON.stringify({
      status: 'inconclusive',
      error: String(error),
    }),
  )
  process.exitCode = 2
}
