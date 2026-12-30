import { randomUUID } from 'node:crypto'
import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    coverage: {
      reportsDirectory: `.artifacts/coverage/${randomUUID()}`,
    },
    include: [
      'scripts/*.test.ts',
      'skills/one-touch/examples/*.test.ts',
      'packages/{*/*,one-touch}/tests/**/*.test.ts',
      'examples/platforms/*.test.ts',
      'examples/vanilla/*.test.ts',
    ],
    watch: false,
  },
})
