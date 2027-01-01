import type { GestureFrame, GestureInstance } from 'one-touch/core'
import { createManager, validatePlugins } from 'one-touch/manager'
import { definePlugin } from 'one-touch/plugin'

/**
 * A failed update exercises the manager's cleanup path after setup has
 * acquired resources but before the new installation can be committed.
 */
const REJECTED = new Error('shortcut setup rejected')

type Logger = (name: string) => void
interface Chain {
  manager: GestureInstance & {
    enable: (name: 'shortcut') => void
    disable: (name: 'shortcut') => void
  }
  graph: {
    edges: readonly {
      consumer: string
      provider: string
      required: boolean
      installed: boolean
    }[]
  }
  diagnose: () => string | undefined
  threshold: () => number | undefined
  update: (value: number, reject: boolean) => boolean
}

function providers(log: Logger) {
  const distance = definePlugin({
    name: 'distance',
    events: [],
    setup({ onDispose }) {
      let start = 0

      log('distance.setup')
      onDispose(() => log('distance.dispose'))

      return {
        extension: {
          read: (frame: GestureFrame) => frame.center.x - start,
        },
        onStart(frame) {
          start = frame.center.x
          log('distance.start')
        },
        reset() {
          start = 0
          log('distance.reset')
        },
      }
    },
  })
  const direction = definePlugin({
    name: 'direction',
    events: [],
    setup({ onDispose }) {
      log('direction.setup')
      onDispose(() => log('direction.dispose'))

      return {
        extension: {
          label: (dx: number) => (dx < 0 ? '←' : '→'),
        },
      }
    },
  })

  return {
    distance,
    direction,
  }
}

function hooks(
  log: Logger,
  report: Logger,
  read: (frame: GestureFrame) => string,
) {
  let moved = false

  return {
    onStart() {
      moved = false
      log('shortcut.start')
      report('—')
    },
    onMove(frame: GestureFrame) {
      if (!moved) {
        log('shortcut.move')
      }

      moved = true
      report(read(frame))
    },
    onFrame(frame: GestureFrame) {
      if (frame.isFirst) {
        log('shortcut.frame')
      }
    },
    onEnd() {
      log('shortcut.end')
    },
    onCancel() {
      report('—')
      log('shortcut.cancel')
    },
    reset() {
      log('shortcut.reset')
    },
    destroy() {
      log('shortcut.destroy')
    },
  }
}

function createChainPlugins(
  log: Logger,
  report: Logger,
  accept: () => boolean,
) {
  const { distance, direction } = providers(log)
  const shortcut = definePlugin({
    name: 'shortcut',
    events: [],
    requires: [distance],
    optional: [direction],
    defaults: {
      threshold: 60,
      reject: false,
    },
    apply() {
      const allowed = accept()

      log(`shortcut.apply · ${String(allowed)}`)

      return allowed
    },
    setup({ options, getExtension, onDispose, onReset }) {
      log(`shortcut.setup · ${options.threshold}`)
      onDispose(() => log('shortcut.dispose'))
      onReset(() => log('shortcut.onReset'))

      if (options.reject) {
        throw REJECTED
      }

      const travel = getExtension('distance')
      const arrow = getExtension('direction')

      return hooks(log, report, frame => {
        const dx = travel.read(frame)
        const sign = arrow?.label(dx) ?? ''

        return Math.abs(dx) >= options.threshold
          ? `${sign} ${Math.round(Math.abs(dx))} px`
          : '—'
      })
    },
  })

  return {
    distance,
    direction,
    shortcut,
  }
}

export function installChain(
  withDirection: boolean,
  log: (name: string) => void,
  report: (message: string) => void,
  accept: () => boolean,
): Chain {
  const { distance, direction, shortcut } = createChainPlugins(
    log,
    report,
    accept,
  )
  const manager = createManager({
    plugins: [distance, ...(withDirection ? [direction] : []), shortcut],
  })

  return {
    manager,
    graph: manager.getDependencyGraph(),
    diagnose() {
      return validatePlugins([shortcut, distance])[0]?.code
    },
    threshold() {
      return manager.getPluginOptions('shortcut').resolved.threshold
    },
    update(threshold: number, reject: boolean) {
      try {
        manager.updateOptions({
          shortcut: {
            threshold,
            reject,
          },
        })

        return true
      } catch (error) {
        if (error !== REJECTED) {
          throw error
        }

        return false
      }
    },
  }
}
