import { defineConfig } from 'tsdown'
import apiSnapshot from 'tsnapi/rolldown'

export default defineConfig({
  clean: true,
  dts: true,
  entry: {
    accessibility: 'src/accessibility.ts',
    angular: 'src/angular.ts',
    animation: 'src/animation.ts',
    constraints: 'src/constraints.ts',
    core: 'src/core.ts',
    devtools: 'src/devtools.ts',
    dom: 'src/dom.ts',
    index: 'src/index.ts',
    ink: 'src/ink.ts',
    interactions: 'src/interactions.ts',
    manager: 'src/manager.ts',
    math: 'src/math.ts',
    miniprogram: 'src/miniprogram.ts',
    path: 'src/path.ts',
    physics: 'src/physics.ts',
    plugin: 'src/plugin.ts',
    presets: 'src/presets.ts',
    react: 'src/react.ts',
    // tsnapi strips a trailing -native as a chunk hash, colliding with react.
    reactNative: 'src/react-native.ts',
    reactNativeReanimated: 'src/react-native-reanimated.ts',
    recognizers: 'src/recognizers.ts',
    scroll: 'src/scroll.ts',
    solid: 'src/solid.ts',
    spatial: 'src/spatial.ts',
    svelte: 'src/svelte.ts',
    vue: 'src/vue.ts',
  },
  platform: 'neutral',
  plugins: [
    apiSnapshot({
      omitArgumentNames: false,
      transformSnapshot: ({ content }) => `// @ts-nocheck\n${content}`,
      typeWidening: false,
    }),
  ],
})
