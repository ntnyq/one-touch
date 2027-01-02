import { useState } from 'react'
import {
  Alert,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  Share,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native'
import { analyze } from './history.ts'
import { SCENARIOS, WINDOW_MS } from './metrics.ts'
import {
  compare,
  profile,
  RATES,
  ROUND_COUNTS,
  summarizeBatch,
} from './series.ts'
import type { Batch, Plan } from './series.ts'
import { styles } from './styles.ts'
import { TouchSurface } from './TouchSurface.tsx'

function Options({
  label,
  items,
  value,
  select,
}: {
  label: string
  items: readonly number[]
  value: number
  select: (n: number) => void
}) {
  return (
    <View style={styles.footer}>
      <Text>{label}</Text>
      {items.map(item => (
        <Pressable
          accessibilityRole='button'
          accessibilityState={{
            selected: item === value,
          }}
          key={item}
          onPress={() => select(item)}
        >
          <Text style={item === value ? styles.link : styles.description}>
            {item}
          </Text>
        </Pressable>
      ))}
    </View>
  )
}

function Settings({ start }: { start: (plan: Plan) => void }) {
  const [hz, setHz] = useState(60)
  const [rounds, setRounds] = useState(5)
  const [warmup, setWarmup] = useState(false)
  const [device, setDevice] = useState('')
  const [build, setBuild] = useState('')

  function launch(scenario: Plan['scenario']) {
    Keyboard.dismiss()
    start({
      scenario,
      hz,
      rounds,
      warmup,
      device: device.trim(),
      build: build.trim(),
      platform: Platform.OS,
      version: String(Platform.Version),
      development: __DEV__,
    })
  }

  return (
    <>
      <Labels
        device={device}
        build={build}
        setDevice={setDevice}
        setBuild={setBuild}
      />
      <Options
        label='Target Hz'
        items={RATES}
        value={hz}
        select={setHz}
      />
      <Options
        label='Rounds'
        items={ROUND_COUNTS}
        value={rounds}
        select={setRounds}
      />
      <View style={styles.footer}>
        <Text>
          One warm-up · {((rounds + Number(warmup)) * WINDOW_MS) / 1000} s total
        </Text>
        <Switch
          accessibilityLabel='Warm-up'
          value={warmup}
          onValueChange={setWarmup}
        />
      </View>
      <Scenarios launch={launch} />
    </>
  )
}

function Labels({
  device,
  build,
  setDevice,
  setBuild,
}: {
  device: string
  build: string
  setDevice: (value: string) => void
  setBuild: (value: string) => void
}) {
  return (
    <View style={styles.footer}>
      <TextInput
        style={styles.field}
        accessibilityLabel='Device label'
        placeholder='Device label'
        value={device}
        maxLength={64}
        onChangeText={setDevice}
      />
      <TextInput
        style={styles.field}
        accessibilityLabel='Build label'
        placeholder='Build label'
        value={build}
        maxLength={64}
        onChangeText={setBuild}
      />
    </View>
  )
}

function Scenarios({
  launch,
}: {
  launch: (scenario: Plan['scenario']) => void
}) {
  return (
    <View style={styles.controls}>
      {SCENARIOS.map(scenario => (
        <Pressable
          key={scenario}
          accessibilityRole='button'
          onPress={() => launch(scenario)}
          style={styles.button}
        >
          <Text style={styles.label}>{scenario}</Text>
        </Pressable>
      ))}
    </View>
  )
}

function Differences({
  comparison,
}: {
  comparison: ReturnType<typeof compare>
}) {
  return (
    <>
      <Text style={styles.result}>Comparison · {comparison.status}</Text>
      {comparison.issues.map(issue => (
        <Text key={issue}>{issue}</Text>
      ))}
      {comparison.changes.map(row => (
        <Text key={row.metric}>
          {row.bad ? 'Regression · ' : ''}
          {row.metric} {row.base.toFixed(2)} → {row.current.toFixed(2)} (limit{' '}
          {row.limit}
          {row.unit})
        </Text>
      ))}
    </>
  )
}

function Medians({ summary }: { summary: ReturnType<typeof summarizeBatch> }) {
  const { median } = summary

  return (
    <>
      {' '}
      {median && (
        <>
          <Text>
            Median {median.fps.toFixed(1)} FPS · p95 {median.p95.toFixed(1)} ms
            · slow {median.slowPercent.toFixed(1)}%
          </Text>
          <Text>
            Median max {median.max.toFixed(1)} ms · worst{' '}
            {summary.worstGap?.toFixed(1)} ms
          </Text>
          {median.blockedFps !== null && (
            <Text>
              JS stall · {median.blockedFps.toFixed(1)} FPS ·{' '}
              {median.changesPerSecond?.toFixed(1)} changes/s
            </Text>
          )}
        </>
      )}
    </>
  )
}

function Rounds({ batch }: { batch: Batch }) {
  return (
    <View>
      {batch.samples.map((sample, index) => (
        <Text key={`${batch.started}-${index}`}>
          #{index + 1} · {sample.total?.fps.toFixed(1)} FPS · p95{' '}
          {sample.total?.p95.toFixed(1)} ms · max {sample.total?.max.toFixed(1)}{' '}
          ms · {sample.total?.slow} slow
          {sample.scenario === 'Block JS'
            && ` · JS ${sample.blockedMs ?? '—'} ms · ${sample.blockedFrames} frames · ${sample.blocked?.moving ?? 0} changes`}
        </Text>
      ))}
    </View>
  )
}

function History({ info }: { info: ReturnType<typeof analyze> }) {
  const fps = info.points
    .slice(-5)
    .map(item => item.values.fps.toFixed(1))
    .join(' → ')

  return (
    <View>
      <Text style={styles.result}>
        Reference · {info.settings.device} · {info.settings.build}
      </Text>
      <Text>Recent FPS · {fps}</Text>
      <Text>
        Calibration · {info.calibration.count} batches · FPS limit{' '}
        {info.calibration.limits.fps.toFixed(2)}%
      </Text>
    </View>
  )
}

function describeResult(batch: Batch, history: Batch[]) {
  const summary = summarizeBatch(batch)
  const base = history[history.length - 1] ?? null
  const info =
    base !== null
    && base.build.trim().length > 0
    && base.version.trim().length > 0
      ? analyze(
          {
            batch: base,
            name: 'session',
          },
          history.filter(item => item.build.trim()),
        )
      : null
  const comparison =
    base && base !== batch
      ? compare(base, batch, info?.calibration.limits)
      : null

  function share() {
    Share.share({
      message: JSON.stringify({
        batch,
        summary,
        comparison,
        baselineStarted: base?.started,
        calibration: info?.calibration,
      }),
    }).catch(() => Alert.alert('Could not share the report'))
  }

  return {
    summary,
    base,
    info,
    comparison,
    share,
  }
}

function Results({
  batch,
  history,
  pin,
}: {
  batch: Batch
  history: Batch[]
  pin: (batch: Batch) => void
}) {
  const { summary, base, info, comparison, share } = describeResult(
    batch,
    history,
  )

  return (
    <View style={styles.report}>
      <Text style={styles.result}>
        {batch.scenario} · {batch.hz} Hz · {summary.valid}/{batch.rounds} valid
        · {summary.outcome}
      </Text>
      <Medians summary={summary} />
      <Rounds batch={batch} />
      {summary.rejected.map(row => (
        <Text key={row.round}>
          Round {row.round} · {row.reason}
        </Text>
      ))}
      {summary.issues.map(issue => (
        <Text key={issue}>{issue}</Text>
      ))}
      {info && <History info={info} />}
      {comparison && <Differences comparison={comparison} />}
      <View style={styles.footer}>
        <Pressable
          accessibilityRole='button'
          onPress={share}
        >
          <Text style={styles.link}>Share JSON</Text>
        </Pressable>
        {summary.issues.length === 0 && base !== batch && (
          <Pressable
            accessibilityRole='button'
            onPress={() => pin(batch)}
          >
            <Text style={styles.link}>
              {base ? 'Replace reference' : 'Set reference'}
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  )
}

export function Dashboard({
  start,
  hidden,
  result,
}: {
  start: (plan: Plan) => void
  hidden: boolean
  result: Batch | null
}) {
  const [references, setReferences] = useState(new Map<string, Batch[]>())
  const key = result ? profile(result) : ''
  const history = references.get(key) ?? []

  function pin(batch: Batch) {
    setReferences(current => new Map(current).set(key, [...history, batch]))
  }

  function clear() {
    setReferences(current => {
      const next = new Map(current)

      next.delete(key)

      return next
    })
  }

  return (
    <ScrollView
      style={hidden ? styles.hidden : styles.panel}
      keyboardShouldPersistTaps='handled'
      automaticallyAdjustKeyboardInsets
    >
      {history.length > 0 && result && (
        <View style={styles.footer}>
          <Text style={styles.result}>
            Ref · {result.device} · {result.scenario} · {result.hz} Hz
          </Text>
          <Pressable
            accessibilityRole='button'
            onPress={clear}
          >
            <Text style={styles.link}>Clear</Text>
          </Pressable>
        </View>
      )}
      {references.size > 0 && (
        <Text>Reference profiles · {references.size}</Text>
      )}
      {!hidden && <TouchSurface />}
      <Settings start={start} />
      {!hidden && result && (
        <Results
          batch={result}
          history={history}
          pin={pin}
        />
      )}
    </ScrollView>
  )
}
