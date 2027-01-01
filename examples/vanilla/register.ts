import { registerHooks } from 'node:module'
import { resolveWorkspaceSource } from '../../scripts/packages.ts'

// Resolve both public imports and their transitive workspace dependencies.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const path = resolveWorkspaceSource(specifier)

    if (path === undefined) {
      return nextResolve(specifier, context)
    }

    const source = new URL(`../../${path}`, import.meta.url)

    return nextResolve(source.href, context)
  },
})
