import { defineConfig } from 'vitest/config'

const release = 'packages/one-touch/tests/release'

export default defineConfig({
  test: {
    fileParallelism: false,
    projects: [
      {
        test: {
          globalSetup: `${release}/pack.ts`,
          include: [
            `${release}/{packages,examples,wechat,installation,dependencies}.release.ts`,
          ],
          name: 'packed',
          testTimeout: 30_000,
        },
      },
      {
        test: {
          hookTimeout: 120_000,
          include: [`${release}/hosts.release.ts`],
          name: 'hosts',
        },
      },
      {
        test: {
          include: [`${release}/simulator.release.ts`],
          name: 'simulator',
          testTimeout: 600_000,
        },
      },
    ],
  },
})
