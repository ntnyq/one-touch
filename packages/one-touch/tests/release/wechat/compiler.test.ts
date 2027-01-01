import { expect, it } from 'vitest'
import { resolveWechatCompiler } from './compiler.ts'

it('preserves an explicit wcc path even when another compiler is available', () => {
  expect(resolveWechatCompiler('/custom/wcc', [process.execPath])).toBe(
    '/custom/wcc',
  )
})

it('selects the first executable file when WECHAT_WCC is blank', () => {
  expect(resolveWechatCompiler('', [process.cwd(), process.execPath])).toBe(
    process.execPath,
  )
})

it('skips compilation when no compiler is configured or installed', () => {
  expect(resolveWechatCompiler('', [])).toBe('')
})
