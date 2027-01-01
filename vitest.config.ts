import vue from '@vitejs/plugin-vue'
import { defineConfig } from 'vitest/config'

export default defineConfig({
  plugins: [vue()],
  resolve: {
    tsconfigPaths: true,
  },
  test: {
    coverage: {
      include: ['packages/{*/*,one-touch}/src/**/*.ts'],
      reporter: ['text', 'json-summary'],
      reportsDirectory: '.artifacts/coverage',
    },
    include: [
      'tests/*.test.ts',
      'docs/tests/*.test.ts',
      'skills/one-touch/examples/*.test.ts',
      'packages/{*/*,one-touch}/tests/**/*.test.ts',
      'examples/platforms/*.test.ts',
      'examples/react-native/*.test.ts',
      'examples/vanilla/*.test.ts',
    ],
    watch: false,
  },
})
