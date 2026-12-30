import { defineConfig } from 'tsdown'

export default defineConfig({
  clean: true,
  dts: true,
  entry: {
    core: 'src/core.ts',
    devtools: 'src/devtools.ts',
    dom: 'src/dom.ts',
    index: 'src/index.ts',
    manager: 'src/manager.ts',
    math: 'src/math.ts',
    miniprogram: 'src/miniprogram.ts',
    physics: 'src/physics.ts',
    plugin: 'src/plugin.ts',
    react: 'src/react.ts',
    recognizers: 'src/recognizers.ts',
    vue: 'src/vue.ts',
  },
  platform: 'neutral',
})
