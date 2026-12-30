import { registerHooks } from 'node:module'
import { packagePaths } from '../../scripts/packages.ts'

// Resolve both public imports and their transitive workspace dependencies.
registerHooks({
  resolve(specifier, context, nextResolve) {
    const entry = /^one-touch(?:\/([\w-]+))?$/.exec(specifier)
    const scoped = /^@one-touch\/([\w-]+)$/.exec(specifier)

    if (!entry && !scoped) {
      return nextResolve(specifier, context)
    }

    const name = scoped?.[1] ?? 'one-touch'
    const directory = packagePaths.get(name)

    if (directory === undefined) {
      return nextResolve(specifier, context)
    }

    const file = entry?.[1] ?? 'index'
    const source = new URL(`../../${directory}/src/${file}.ts`, import.meta.url)

    return nextResolve(source.href, context)
  },
})
