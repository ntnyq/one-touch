import { defineConfig } from '@tarojs/cli'

export default defineConfig<'vite'>({
  projectName: 'one-touch-taro-vue',
  designWidth: 750,
  sourceRoot: 'src',
  outputRoot: 'dist',
  framework: 'vue3',
  compiler: 'vite',
  mini: {},
})
