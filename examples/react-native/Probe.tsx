import { useCallback, useEffect, useRef } from 'react'
import { AppState } from 'react-native'
import {
  useFrameCallback,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated'
import type { FrameInfo, SharedValue } from 'react-native-reanimated'
import { scheduleOnRN } from 'react-native-worklets'
import { collect, report, stall, WINDOW_MS } from './metrics.ts'
import type {
  Frame,
  Observations,
  Report,
  Scenario,
  Window,
} from './metrics.ts'

export interface ProbeProps {
  x: SharedValue<number>
  pans: SharedValue<number>
  holds: SharedValue<number>
  progress: SharedValue<number>
  scenario: Scenario
  hz: number
  done: (result: Report | null) => void
}

function useReceiver({ done, hz, scenario }: ProbeProps) {
  const live = useRef(false)
  const block = useRef<Window | null>(null)

  useEffect(() => {
    live.current = true
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active' && live.current) {
        live.current = false
        done(null)
      }
    })

    // The app may enter the background between two consecutive round subscriptions.
    if (AppState.currentState === 'background') {
      live.current = false
      done(null)
    }

    return () => {
      live.current = false
      subscription.remove()
    }
  }, [done])
  const load = useCallback(() => {
    if (!live.current || block.current) {
      return
    }

    const start = Date.now()

    stall(() => performance.now())
    block.current = {
      start,
      end: Date.now(),
    }
  }, [])
  const finish = useCallback(
    (frames: Frame[], events: Observations) => {
      if (!live.current) {
        return
      }

      live.current = false
      done(
        report({
          scenario,
          hz,
          frames,
          events,
          block: block.current,
        }),
      )
    },
    [done, hz, scenario],
  )

  return {
    load,
    finish,
  }
}

// Mounted only while a run is active. Reanimated unregisters the callback on unmount.
export function Probe(props: ProbeProps) {
  const { x, pans, holds, scenario, progress } = props
  const { load, finish } = useReceiver(props)
  const samples = useSharedValue<Frame[] | null>(null)
  const animation = useSharedValue<Observations['animation']>('idle')
  const sample = useCallback(
    ({ timestamp }: FrameInfo) => {
      'worklet'

      if (progress.value >= 1) {
        return
      }

      samples.value ??= []
      const frames = samples.value

      if (!frames.length && scenario !== 'Race') {
        x.value = -84
        animation.value = 'running'
        x.value = withTiming(
          84,
          {
            duration: 3000,
          },
          finished => {
            'worklet'
            animation.value = finished === true ? 'completed' : 'cancelled'
          },
        )
      }

      // The array has no reactive subscribers. Transfer it to JS once, after the final frame.
      const action = collect(
        frames,
        {
          timestamp,
          wall: Date.now(),
          x: x.value,
        },
        scenario === 'Block JS',
      )

      progress.value = Math.min(
        1,
        (timestamp - (frames[0]?.timestamp ?? timestamp)) / WINDOW_MS,
      )

      if (action === 'block') {
        scheduleOnRN(load)
      }

      if (action === 'finish') {
        scheduleOnRN(finish, [...frames], {
          pans: pans.value,
          holds: holds.value,
          animation: animation.value,
        })
      }
    },
    [progress, samples, scenario, x, animation, load, finish, pans, holds],
  )

  useFrameCallback(sample)

  return null
}
