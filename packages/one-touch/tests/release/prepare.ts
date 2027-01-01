import preparePackedPackages from './pack.ts'
import { prepareExampleTypeChecks } from './shared/readmes.ts'

preparePackedPackages()
await import('./shared/imports.ts')
prepareExampleTypeChecks()
