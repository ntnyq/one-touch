import { join, resolve } from 'node:path'
import { expect, it } from 'vitest'
import {
  createWorkspaceAliases,
  resolveWorkspaceSource,
} from '../scripts/packages.ts'

it('resolves aggregate entries and scoped packages without claiming external imports', () => {
  expect(resolveWorkspaceSource('one-touch')).toBe(
    'packages/one-touch/src/index.ts',
  )
  expect(resolveWorkspaceSource('one-touch/react-native')).toBe(
    'packages/one-touch/src/react-native.ts',
  )
  expect(resolveWorkspaceSource('@one-touch/core')).toBe(
    join('packages/engine/core', 'src/index.ts'),
  )
  expect(resolveWorkspaceSource('@one-touch/unknown')).toBeUndefined()
  expect(resolveWorkspaceSource('one-touch/dom/internal')).toBeUndefined()
  expect(resolveWorkspaceSource('vue')).toBeUndefined()
})

it('limits documentation aliases to exact entries under the selected checkout', () => {
  const root = resolve('checkout')
  const aliases = createWorkspaceAliases(root, ['index', 'dom'])

  expect(aliases).toStrictEqual([
    {
      find: /^one-touch$/,
      replacement: resolve(root, 'packages/one-touch/src/index.ts'),
    },
    {
      find: /^one-touch\/dom$/,
      replacement: resolve(root, 'packages/one-touch/src/dom.ts'),
    },
  ])
  expect(createWorkspaceAliases(root)).toContainEqual({
    find: '@one-touch/core',
    replacement: resolve(root, 'packages/engine/core/src/index.ts'),
  })
})
