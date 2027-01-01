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
] as const)('checks tap, hold and relaunch in %s', verifySimulatorGestures)

function verifySimulatorGestures(host: string, label: string) {
  const project = resolve(
    'examples',
    host,
    host === 'uni-app' ? 'dist/build/mp-weixin' : 'dist',
  )

  function runWechatIdeCommand(tool: string, ...args: string[]) {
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

  function sendTouchAction(action: string, wait = '0') {
    runWechatIdeCommand(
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

  function assertSurfaceText(expected: string) {
    const content = runWechatIdeCommand(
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

  const opened = runWechatIdeCommand(
    'open_project_window',
    '--window-mode',
    'fullMode',
  )

  assert.ok(typeof opened === 'object' && opened !== null && 'type' in opened)

  try {
    runWechatIdeCommand(
      'automation_navigate',
      '--action',
      'reLaunch',
      '--url',
      '/Surface',
      '--wait-for-selector',
      '#surface',
    )
    assertSurfaceText('Tap 0 · Hold 0 Ready')
    sendTouchAction('tap')
    assertSurfaceText('Tap 1 · Hold 0 tap')
    sendTouchAction('touchstart')
    sendTouchAction('touchend', '1')
    assertSurfaceText('Tap 1 · Hold 1 longPress')
    runWechatIdeCommand(
      'simulator_screenshot',
      '--path',
      resolve(screenshots, `${host}.png`),
      '--optimize',
      'false',
    )
    runWechatIdeCommand(
      'automation_navigate',
      '--action',
      'reLaunch',
      '--url',
      '/Surface',
    )
    sendTouchAction('tap', '1')
    assertSurfaceText('Tap 1 · Hold 0 tap')
  } finally {
    if (opened.type === 'newopen') {
      runWechatIdeCommand('close_project_window')
    }
  }
}
