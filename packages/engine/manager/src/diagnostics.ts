import { validateRule } from './composition.ts'
import { REGISTRATION_ERROR } from './constants.ts'
import { validateDependencies } from './dependencies.ts'
import type { DependencyEdge } from './dependencies.ts'
import type { ReportIssue } from './registry.ts'
import { validateRegistrations } from './registry.ts'
import type {
  CompositionRule,
  PluginDiagnostic,
  PluginRegistration,
} from './types.ts'

/**
 * Check registration order and composition without resolving options or running setup.
 * @param plugins - Descriptors in the intended installation order.
 * @param rules - Composition rules to check against the registered recognizers.
 * @returns Registration failures, or an empty list if all declarations are valid.
 * Descriptor errors must be fixed before dependencies and rules can be checked.
 * @example
 * ```typescript
 * import { createRaceRule, validatePlugins } from 'one-touch/manager'
 * import { createPan, createSwipe } from 'one-touch/recognizers'
 * const issues = validatePlugins([createPan(), createSwipe()], [createRaceRule('pan', 'swipe')])
 * console.log(issues.length) // 0
 * ```
 */
export function validatePlugins(
  plugins: readonly PluginRegistration[],
  rules: readonly CompositionRule[] = [],
): readonly PluginDiagnostic[] {
  const positions = new Map<string, number>()
  const issues: PluginDiagnostic[] = []

  function report(issue: PluginDiagnostic) {
    const { plugin, relatedPlugin } = issue
    const pluginIndex =
      issue.pluginIndex
      ?? (plugin === undefined ? undefined : positions.get(plugin))
    const relatedIndex =
      relatedPlugin === undefined ? undefined : positions.get(relatedPlugin)

    issues.push({
      ...issue,
      ...(pluginIndex !== undefined && {
        pluginIndex,
      }),
      ...(relatedIndex !== undefined && {
        relatedIndex,
      }),
    })
  }

  const registry = validateRegistrations(plugins, report, positions)

  // An incomplete registry would produce spurious missing providers and members.
  if (issues.length) {
    return issues
  }

  const dependencies: PluginDiagnostic[] = []
  const edges = validateDependencies(plugins, registry, issue =>
    dependencies.push(issue),
  )

  if (dependencies.length) {
    reportDependencies(dependencies, edges, report)
  }

  const assigned = new Set<string>()

  for (const [ruleIndex, rule] of rules.entries()) {
    validateRule(rule, registry, assigned, issue =>
      report({
        ...issue,
        ruleIndex,
      }),
    )
  }

  return issues
}

/**
 * Distinguish misplaced providers from cycles after checking all declarations.
 * @param issues - Failures in declaration order.
 * @param edges - Direct dependencies, including optional references.
 * @param report - Receiver for direct paths and closed cycles.
 */
function reportDependencies(
  issues: readonly PluginDiagnostic[],
  edges: readonly DependencyEdge[],
  report: ReportIssue,
) {
  const graph = indexProviders(edges)
  const reported = new Set<DependencyEdge>()

  for (const issue of issues) {
    const { plugin, relatedPlugin } = issue

    if (plugin === undefined || relatedPlugin === undefined) {
      report(issue)
      continue
    }

    const path = [plugin, relatedPlugin]
    const edge = graph.get(plugin)?.get(relatedPlugin)

    if (!edge || issue.code !== REGISTRATION_ERROR.dependencyOrder) {
      report({
        ...issue,
        path,
      })
      continue
    }

    // A single cycle can violate the installation order at several edges.
    if (reported.has(edge)) {
      continue
    }

    const cycle = findCycle(edge, graph)

    if (cycle) {
      for (const member of cycle) {
        reported.add(member)
      }

      const names = [plugin, ...cycle.map(member => member.provider)]

      report({
        ...issue,
        code: REGISTRATION_ERROR.dependencyCycle,
        path: names,
        message: `Circular dependency: ${names.join(' -> ')}`,
      })
    } else {
      report({
        ...issue,
        path,
        message: `Install ${relatedPlugin} before ${plugin}`,
      })
    }
  }
}

/**
 * Index installed declarations by both endpoints for cycle detection.
 * @param edges - Direct dependencies in registration order.
 * @returns Requested providers grouped by consumer.
 */
function indexProviders(edges: readonly DependencyEdge[]) {
  const graph = new Map<string, Map<string, DependencyEdge>>()

  for (const edge of edges) {
    if (edge.installed) {
      const providers =
        graph.get(edge.consumer) ?? new Map<string, DependencyEdge>()

      providers.set(edge.provider, edge)
      graph.set(edge.consumer, providers)
    }
  }

  return graph
}

/**
 * Search from the late provider for a path back to the consumer. The map
 * preserves breadth-first order and records each predecessor for reconstruction.
 * @param first - Out-of-order declaration to diagnose.
 * @param graph - Registered providers grouped by consumer.
 * @returns Shortest closed path through the declaration, if one exists.
 */
function findCycle(
  first: DependencyEdge,
  graph: ReadonlyMap<string, ReadonlyMap<string, DependencyEdge>>,
) {
  const previous = new Map([[first.provider, first]])

  for (const name of previous.keys()) {
    if (name === first.consumer) {
      const cycle: DependencyEdge[] = []
      let edge = previous.get(name)

      while (edge) {
        cycle.push(edge)
        previous.delete(edge.provider)
        edge = previous.get(edge.consumer)
      }

      return cycle.toReversed()
    }

    for (const edge of graph.get(name)?.values() ?? []) {
      if (!previous.has(edge.provider)) {
        previous.set(edge.provider, edge)
      }
    }
  }

  return undefined
}
