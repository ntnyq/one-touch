import { TRACE } from '@one-touch/manager'
import type { GestureTrace } from '@one-touch/manager'
import { summarizeTimes } from './profile.ts'

/**
 * Only completed plugin operations contribute to timing statistics.
 */
type Operation = Extract<GestureTrace, { kind: typeof TRACE.lifecycle }>

/**
 * Group by registration and phase without combining names into ambiguous keys.
 * @param timeline - Notifications since the last debugger clear.
 * @param inventory - Optional registration order and selection from getPlugins().
 * @returns One row per observed phase with inclusive durations in milliseconds.
 */
export function summarizePlugins(
  timeline: readonly GestureTrace[],
  inventory?: readonly { readonly name: string }[],
) {
  const groups = new Map<string, Map<Operation['phase'], number[]>>()

  for (const entry of timeline) {
    if (entry.kind !== TRACE.lifecycle) {
      continue
    }

    const phases =
      groups.get(entry.plugin) ?? new Map<Operation['phase'], number[]>()
    const values = phases.get(entry.phase) ?? []

    values.push(entry.durationMs)
    phases.set(entry.phase, values)
    groups.set(entry.plugin, phases)
  }

  const names = inventory?.map(item => item.name) ?? [...groups.keys()]

  return names.flatMap(plugin =>
    Array.from(groups.get(plugin) ?? [], ([phase, values]) => {
      const { count, mean, p95, max } = summarizeTimes(values)

      return {
        /**
         * Registration name shared with the manager inventory.
         */
        plugin,
        /**
         * Measured operation in first completion order.
         */
        phase,
        /**
         * Completed calls, including errors and zero-duration samples.
         */
        count,
        /**
         * Sum of inclusive durations in milliseconds.
         */
        totalMs: values.reduce((sum, value) => sum + value, 0),
        /**
         * Arithmetic mean in milliseconds.
         */
        meanMs: mean ?? 0,
        /**
         * Nearest-rank 95th percentile in milliseconds.
         */
        p95Ms: p95 ?? 0,
        /**
         * Longest call in milliseconds.
         */
        maxMs: max ?? 0,
      }
    }),
  )
}
