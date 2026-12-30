import { page } from './page.ts'

declare function Page(config: typeof page): void
Page(page)
