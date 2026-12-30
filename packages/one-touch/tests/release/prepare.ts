import setup from './pack.ts'
import { extractReadmes } from './readmes.ts'

setup()
await import('./imports.ts')
extractReadmes()
