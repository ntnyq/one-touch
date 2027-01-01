import type { Policy } from '../../../../examples/vanilla/inspectPreset.ts'

/**
 * Display the two recognizers in the order used by the composition rule.
 * @param policy - Composition mode and ordered recognizers.
 * @returns Summary shown by both inspectors.
 */
export function formatPolicySummary(policy: Policy) {
  const { mode, first, second } = policy

  return `${mode} (${first}, ${second})`
}
