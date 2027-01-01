export const SCENARIOS = ['Baseline', 'Block JS', 'Race', 'Interrupt'] as const
export type Scenario = (typeof SCENARIOS)[number]
export const WINDOW_MS = 4000
export const BLOCK_MS = 750

export interface Frame {
  timestamp: number
  wall: number
  x: number
}

export interface Window {
  start: number
  end: number
}

export interface Observations {
  pans: number
  holds: number
  animation: 'idle' | 'running' | 'completed' | 'cancelled'
}

export function collect(frames: Frame[], frame: Frame, block: boolean) {
  'worklet'
  const first = frames[0]?.timestamp ?? frame.timestamp
  const previous = frames[frames.length - 1]?.timestamp ?? first

  frames.push(frame)

  if (frame.timestamp - first >= WINDOW_MS) {
    return 'finish'
  }

  if (block && previous - first < 1000 && frame.timestamp - first >= 1000) {
    return 'block'
  }

  return 'sample'
}

export function stall(now: () => number) {
  const start = now()

  // Deliberately occupy only the RN runtime. Never call this from a worklet.
  while (now() - start < BLOCK_MS) {
    // Keep the load independent of timer resolution.
  }

  return now() - start
}

function summarize(frames: Frame[], hz: number) {
  const intervals: number[] = []
  let moving = 0

  for (const [index, frame] of frames.entries()) {
    const previous = frames[index - 1]

    if (!previous) {
      continue
    }

    const interval = frame.timestamp - previous.timestamp

    if (!Number.isFinite(interval) || interval <= 0) {
      throw new RangeError('Invalid frame clock')
    }

    intervals.push(interval)

    if (frame.x !== previous.x) {
      moving++
    }
  }

  if (!intervals.length) {
    return null
  }

  const duration = intervals.reduce((sum, ms) => sum + ms, 0)

  intervals.sort((a, b) => a - b)
  const budget = 1000 / hz

  return {
    duration,
    intervals: intervals.length,
    fps: (1000 * intervals.length) / duration,
    p95: intervals[Math.ceil(intervals.length * 0.95) - 1] ?? 0,
    max: intervals[intervals.length - 1] ?? 0,
    slow: intervals.filter(ms => ms > budget * 1.5).length,
    moving,
  }
}

export function outcome(scenario: Scenario, events: Observations) {
  const { pans, holds, animation } = events

  if (scenario === 'Race') {
    if (pans + holds !== 1) {
      return 'Repeat with one gesture'
    }

    return pans === 1 ? 'Pan won' : 'Hold won'
  }

  if (scenario === 'Interrupt') {
    return animation === 'cancelled' && pans === 1
      ? 'Pan interrupted animation'
      : 'Interruption not observed'
  }

  return animation === 'completed' && pans === 0
    ? 'Playback completed'
    : 'Playback incomplete'
}

// Include gaps before the first and after the last callback during the stall.
function windowRate(frames: Frame[], block: Window, count: number) {
  if (
    block.end <= block.start
    || (frames[0]?.wall ?? Infinity) > block.start
    || (frames[frames.length - 1]?.wall ?? -Infinity) < block.end
  ) {
    return null
  }

  return (1000 * count) / (block.end - block.start)
}

export function report({
  scenario,
  hz,
  frames,
  events,
  block,
}: {
  scenario: Scenario
  hz: number
  frames: Frame[]
  events: Observations
  block: Window | null
}) {
  if (!Number.isFinite(hz) || hz <= 0) {
    throw new RangeError('Invalid target frequency')
  }

  const total = summarize(frames, hz)
  const during = block
    ? frames.filter(
        frame => frame.wall >= block.start && frame.wall < block.end,
      )
    : []

  const blocked = summarize(during, hz)

  return {
    scenario,
    hz,
    total,
    events,
    outcome: outcome(scenario, events),
    blockedMs: block ? block.end - block.start : null,
    blockedFrames: during.length,
    blockedFps: block ? windowRate(frames, block, during.length) : null,
    blocked,
  }
}

export type Report = ReturnType<typeof report>
