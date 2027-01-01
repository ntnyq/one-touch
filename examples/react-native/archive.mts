import { createHash } from 'node:crypto'
import {
  existsSync,
  mkdirSync,
  readFileSync,
  readdirSync,
  renameSync,
  writeFileSync,
} from 'node:fs'
import { basename, join } from 'node:path'
import { isDeepStrictEqual } from 'node:util'
import { point } from './history.ts'
import { readBatch, readLimits } from './readReport.ts'
import { LIMITS, profile } from './series.ts'
import type { Batch } from './series.ts'

function load(path: string): unknown {
  return JSON.parse(readFileSync(path, 'utf8'))
}

export function loadReport(path: string) {
  try {
    const batch = readBatch(load(path))

    point(batch)

    return batch
  } catch (error) {
    throw new Error(`${path} — ${String(error)}`, {
      cause: error,
    })
  }
}

export function reports(dir: string) {
  return readdirSync(dir, {
    withFileTypes: true,
  })
    .filter(item => item.name.endsWith('.json'))
    .map(item => {
      if (!item.isFile()) {
        throw new Error('Expected a regular report file')
      }

      return {
        name: basename(item.name, '.json'),
        batch: loadReport(join(dir, item.name)),
      }
    })
    .toSorted((a, b) => a.name.localeCompare(b.name))
}

function identity(batch: Batch) {
  return `${createHash('sha256')
    .update(profile(batch))
    .digest('hex')
    .slice(0, 20)}-${Date.parse(batch.started)}`
}

export function archive(root: string) {
  const pins = join(root, 'baselines')
  const folder = join(root, 'history')
  const config = join(root, 'limits.json')
  const refs = existsSync(pins) ? reports(pins) : []
  const history = existsSync(folder)
    ? reports(folder).map(item => item.batch)
    : []
  const unique = new Set(refs.map(ref => profile(ref.batch)))

  if (unique.size !== refs.length) {
    throw new Error('Duplicate baseline profiles')
  }

  return {
    refs,
    history,
    limits: existsSync(config) ? readLimits(load(config)) : LIMITS,
  }
}

export function record(root: string, batch: Batch) {
  point(batch)
  const dir = join(root, 'history')

  mkdirSync(dir, {
    recursive: true,
  })
  const file = join(dir, `${identity(batch)}.json`)

  if (existsSync(file)) {
    if (!isDeepStrictEqual(loadReport(file), batch)) {
      throw new Error(`Conflicting historical sample: ${file}`)
    }

    return file
  }

  writeFileSync(
    file,
    `${JSON.stringify(
      {
        batch,
      },
      null,
      2,
    )}\n`,
    {
      flag: 'wx',
    },
  )

  return file
}

export function pin(
  root: string,
  name: string,
  batch: Batch,
  replace: boolean,
) {
  if (!/^[a-z0-9][a-z0-9_-]{0,63}$/.test(name)) {
    throw new Error('Use a lowercase baseline name without paths')
  }

  const { refs } = archive(root)
  const previous = refs.find(ref => ref.name === name)

  if (previous && !replace) {
    throw new Error('Baseline exists. Use --replace to change it.')
  }

  if (
    refs.some(ref => ref.name !== name && profile(ref.batch) === profile(batch))
  ) {
    throw new Error('Profile already pinned under another name')
  }

  const dir = join(root, 'baselines')
  const file = join(dir, `${name}.json`)

  point(batch)

  if (previous) {
    record(root, previous.batch)
  }

  record(root, batch)
  mkdirSync(dir, {
    recursive: true,
  })
  const data = `${JSON.stringify(
    {
      batch,
    },
    null,
    2,
  )}\n`

  if (previous) {
    const temp = `${file}.${process.pid}.tmp`

    writeFileSync(temp, data, {
      flag: 'wx',
    })
    renameSync(temp, file)
  } else {
    writeFileSync(file, data, {
      flag: 'wx',
    })
  }

  return file
}
