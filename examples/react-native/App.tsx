import { createReanimatedAdapter } from 'one-touch/react-native-reanimated'
import { useCallback, useMemo, useState } from 'react'
import { Pressable, Text, View } from 'react-native'
import {
  Gesture,
  GestureDetector,
  GestureHandlerRootView,
} from 'react-native-gesture-handler'
import type { SharedValue } from 'react-native-reanimated'
import Animated, {
  cancelAnimation,
  makeMutable,
  useAnimatedStyle,
  useSharedValue,
  withDecay,
  withSpring,
} from 'react-native-reanimated'
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context'
import { isWorkletFunction, scheduleOnRN } from 'react-native-worklets'
import { Dashboard } from './Dashboard.tsx'
import type { Report, Scenario } from './metrics.ts'
import { Probe } from './Probe.tsx'
import { begin, receive } from './series.ts'
import type { Lab, Plan, Session } from './series.ts'
import { styles } from './styles.ts'
import { fitTile, STAGE_HEIGHT, TILE_SIZE } from './tile.ts'

const verticalLimit = (STAGE_HEIGHT - TILE_SIZE) / 2

const native = createReanimatedAdapter({
  Gesture,
  makeMutable,
  cancelAnimation,
  withDecay,
  withSpring,
  isWorkletFunction,
})

function useTileGestures(scenario: Scenario | null) {
  const pans = useSharedValue(0)
  const holds = useSharedValue(0)
  const x = useSharedValue(0)
  const y = useSharedValue(0)
  const scale = useSharedValue(1)
  const angle = useSharedValue(0)
  const [releases, setReleases] = useState(0)
  const gestures = useMemo(() => {
    const recordRelease = () => setReleases(count => count + 1)
    const pan = native
      .pan({
        x: {
          position: x,
          min: -96,
          max: 96,
          overscroll: 24,
          snapPoints: [-96, 0, 96],
        },
        y: {
          position: y,
          min: -verticalLimit,
          max: verticalLimit,
          overscroll: 24,
          decay: true,
        },
      })
      .averageTouches(true)
      .onEnd((_event, success) => {
        'worklet'

        if (success) {
          pans.value++

          if (!scenario) {
            scheduleOnRN(recordRelease)
          }
        }
      })

    if (scenario === 'Race') {
      return raceGestures(pan, holds)
    }

    return compose(pan, scale, angle)
  }, [x, y, scale, angle, pans, holds, scenario])

  return {
    x,
    y,
    scale,
    angle,
    gestures,
    releases,
    pans,
    holds,
  }
}

function raceGestures(
  pan: ReturnType<typeof Gesture.Pan>,
  holds: SharedValue<number>,
) {
  const count = holds
  const hold = Gesture.LongPress()
    .minDuration(450)
    .maxDistance(10)
    .onEnd((_event, success) => {
      'worklet'

      if (success) {
        count.value++
      }
    })

  return Gesture.Race(pan.minDistance(12), hold)
}

function compose(
  pan: ReturnType<typeof Gesture.Pan>,
  scale: SharedValue<number>,
  angle: SharedValue<number>,
) {
  const pinch = native.pinch({
    position: scale,
    min: 0.5,
    max: 1.8,
    overscroll: 0.15,
  })
  const rotation = native.rotation({
    position: angle,
    min: -Math.PI,
    max: Math.PI,
    snapPoints: [-Math.PI, -Math.PI / 2, 0, Math.PI / 2, Math.PI],
  })

  return Gesture.Simultaneous(pan, pinch, rotation)
}

function useTile(scenario: Scenario | null) {
  const { x, y, scale, angle, gestures, releases, pans, holds } =
    useTileGestures(scenario)
  const progress = useSharedValue(0)
  const bar = useAnimatedStyle(() => ({
    width: `${progress.value * 100}%` as const,
  }))
  const stage = useSharedValue({
    width: 0,
    height: 0,
  })
  const style = useAnimatedStyle(() => {
    const tile = fitTile(
      stage.value,
      {
        x: x.value,
        y: y.value,
      },
      scale.value,
      angle.value,
    )

    return {
      transform: [
        {
          translateX: tile.x,
        },
        {
          translateY: tile.y,
        },
        {
          scale: tile.scale,
        },
        {
          rotate: `${angle.value}rad`,
        },
      ],
    }
  })

  function reset() {
    x.value = withSpring(0)
    y.value = withSpring(0)
    scale.value = withSpring(1)
    angle.value = withSpring(0)
  }

  return {
    stage,
    gestures,
    style,
    releases,
    reset,
    bar,
    metrics: {
      pans,
      holds,
      x,
      progress,
    },
  }
}

const instructions = {
  Baseline: 'Watch the animation without touching the tile.',
  'Block JS': 'Hands off. JS pauses for 750 ms after one second.',
  Race: 'Drag once or hold still for 450 ms, then release.',
  Interrupt: 'Grab the moving tile, drag and release before 3 s.',
}

interface Run {
  scenario: Scenario
  hz: number
}

function Stage({
  run,
  done,
}: {
  run: Run | null
  done: (result: Report | null) => void
}) {
  const { stage, gestures, style, releases, reset, bar, metrics } = useTile(
    run?.scenario ?? null,
  )

  return (
    <>
      <Text style={styles.description}>
        {run
          ? instructions[run.scenario]
          : 'Drag, pinch or rotate the tile. Choose a test below. Each round lasts four seconds.'}
      </Text>
      <GestureDetector gesture={gestures}>
        <View
          style={styles.stage}
          onLayout={({ nativeEvent }) => {
            stage.value = nativeEvent.layout
          }}
        >
          <Animated.View style={[styles.tile, style]}>
            <Text style={styles.mark}>↑</Text>
          </Animated.View>
        </View>
      </GestureDetector>
      {run ? (
        <>
          <Probe
            {...run}
            {...metrics}
            done={done}
          />
          <Animated.View style={[styles.bar, bar]} />
          <Text style={styles.description}>
            {run.scenario} · {run.hz} Hz
          </Text>
        </>
      ) : (
        <View style={styles.footer}>
          <Text style={styles.description}>Pan releases · {releases}</Text>
          <Pressable
            accessibilityRole='button'
            onPress={reset}
            style={styles.button}
          >
            <Text style={styles.label}>Reset</Text>
          </Pressable>
        </View>
      )}
    </>
  )
}

function roundLabel({ warming, batch }: Session) {
  return warming
    ? 'Warm-up'
    : `Round ${batch.samples.length + 1} / ${batch.rounds}`
}

export default function App() {
  const [lab, setLab] = useState<Lab>({
    session: null,
    result: null,
  })
  const { session, result } = lab
  const start = (plan: Plan) => {
    const next = begin(plan)

    setLab(previous =>
      previous.session
        ? previous
        : {
            ...previous,
            session: next,
          },
    )
  }
  const done = useCallback(
    (value: Report | null) => {
      setLab(state => receive(state, session, value))
    },
    [session],
  )
  const run = session?.batch ?? null
  const index = session ? roundLabel(session) : 'demo'

  return (
    <GestureHandlerRootView>
      <SafeAreaProvider>
        <SafeAreaView style={styles.root}>
          <Text style={styles.title}>OneTouch · UI frames</Text>
          <Stage
            key={index}
            run={run}
            done={done}
          />
          {run && (
            <View style={styles.footer}>
              <Text>{index}</Text>
              <Pressable
                accessibilityRole='button'
                onPress={() => done(null)}
                style={styles.button}
              >
                <Text style={styles.label}>Stop and discard</Text>
              </Pressable>
            </View>
          )}
          <Dashboard
            hidden={run !== null}
            start={start}
            result={result}
          />
        </SafeAreaView>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  )
}
