import { build } from 'rolldown'

export function bundleExampleEntry(options: {
  input: string
  file: string
  format: 'iife' | 'cjs' | 'esm'
  tsconfig?: false
  define?: Record<string, string>
}) {
  const { input, file, format, define = {}, ...config } = options

  return build({
    input,
    ...config,
    platform: 'neutral',
    transform: {
      target: 'es2018',
      define,
    },
    output: {
      format,
      file,
    },
    onLog(level, log, handler) {
      handler(level === 'warn' ? 'error' : level, log)
    },
  })
}
