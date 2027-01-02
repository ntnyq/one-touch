import { mkdirSync, symlinkSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export function linkFrameworkHosts(modules: string) {
  mkdirSync(join(modules, '@angular'), {
    recursive: true,
  })

  for (const [folder, peer] of Object.entries({
    angular: '@angular/core',
    react: 'react',
    vue: 'vue',
    solid: 'solid-js',
    svelte: 'svelte',
  })) {
    symlinkSync(
      resolve('packages/integrations', folder, 'node_modules', peer),
      join(modules, peer),
      'junction',
    )
  }

  mkdirSync(join(modules, '@types'), {
    recursive: true,
  })
  symlinkSync(
    resolve('packages/integrations/react/node_modules/@types/react'),
    join(modules, '@types/react'),
    'junction',
  )
  // Node loads partially compiled directives without the Angular application linker.
  const angular = createRequire(
    resolve('packages/integrations/angular/package.json'),
  )

  return pathToFileURL(angular.resolve('@angular/compiler')).href
}
