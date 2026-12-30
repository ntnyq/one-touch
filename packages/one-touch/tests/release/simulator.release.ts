import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdirSync, mkdtempSync } from 'node:fs'
import { resolve } from 'node:path'
import { test } from 'vitest'

mkdirSync('.artifacts/hosts', {
  recursive: true,
})

const screenshots = mkdtempSync(resolve('.artifacts/hosts/run-'))

test.each([
  ['taro-react', 'Taro React'],
  ['taro-vue', 'Taro Vue'],
  ['uni-app', 'uni-app'],
] as const)('checks tap, hold and relaunch in %s', verifySimulator)

function verifySimulator(host: string, label: string) {
  const project = resolve(
    'examples',
    host,
    host === 'uni-app' ? 'dist/build/mp-weixin' : 'dist',
  )

  function run(tool: string, ...args: string[]) {
    const raw = execFileSync(
      'wechatide',
      [
        '-c',
        process.env['WECHAT_IDE_CLIENT'] ?? 'one-touch',
        tool,
        '--project',
        project,
        ...args,
      ],
      {
        encoding: 'utf8',
        timeout: 45000,
      },
    )
    const response: unknown = JSON.parse(raw)

    assert.ok(
      typeof response === 'object'
        && response !== null
        && 'ok' in response
        && response.ok === true
        && 'result' in response,
      raw,
    )

    const { result } = response

    if (typeof result === 'object' && result !== null && 'taskId' in result) {
      throw new Error(
        'Confirm CLI authorization in WeChat DevTools before running the simulator tests.',
      )
    }

    return result
  }

  function touch(action: string, wait = '0') {
    run(
      'automation_element_action',
      '--action',
      action,
      '--x',
      '110',
      '--y',
      '130',
      '--wait',
      wait,
    )
  }

  function check(expected: string) {
    const content = run(
      'automation_element_action',
      '--action',
      'text',
      '--selector',
      '#surface',
      '--wait-for-selector',
      '#surface',
    )

    assert.ok(typeof content === 'string')
    assert.equal(
      content.replaceAll(/\s/g, ''),
      `${label} · ${expected}`.replaceAll(/\s/g, ''),
    )
  }

  const opened = run('open_project_window', '--window-mode', 'fullMode')

  assert.ok(typeof opened === 'object' && opened !== null && 'type' in opened)

  try {
    run(
      'automation_navigate',
      '--action',
      'reLaunch',
      '--url',
      '/Surface',
      '--wait-for-selector',
      '#surface',
    )
    check('Tap 0 · Hold 0 Ready')
    touch('tap')
    check('Tap 1 · Hold 0 tap')
    touch('touchstart')
    touch('touchend', '1')
    check('Tap 1 · Hold 1 longPress')
    run(
      'simulator_screenshot',
      '--path',
      resolve(screenshots, `${host}.png`),
      '--optimize',
      'false',
    )
    run('automation_navigate', '--action', 'reLaunch', '--url', '/Surface')
    touch('tap', '1')
    check('Tap 1 · Hold 0 tap')
  } finally {
    if (opened.type === 'newopen') {
      run('close_project_window')
    }
  }
}
