import { defineConfig } from '@tarojs/cli'

export default defineConfig<'vite'>({
  projectName: 'one-touch-taro-react',
  designWidth: 750,
  sourceRoot: 'src',
  outputRoot: 'dist',
  framework: 'react',
  compiler: 'vite',
  mini: {},
})
