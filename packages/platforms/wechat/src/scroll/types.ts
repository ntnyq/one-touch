import type { Handoff, HandoffMode, InertiaOptions } from '../types.ts'
import type { ScrollState } from './scroll.ts'

/**
 * Minimal selector query for measuring the slotted content and viewport.
 */
type Rect = { width: number; height: number }
/**
 * Selector operations required by the coordinator.
 */
type Query = {
  select(selector: string): { boundingClientRect(): unknown }
  exec(done: (rects: (Rect | null)[]) => void): void
}

/**
 * The native scroll offset and the sum of all enclosing translations.
 */
type Layout = { position: number; offset: number }

/**
 * Component methods use only the native APIs needed for layout and dispatch.
 */
export type ScrollHost = {
  data: Layout & {
    axis: string
    strategy: string
    extents: number[]
    inertia: boolean
    inertiaOptions?: InertiaOptions
    handoffMode?: HandoffMode
    snap?: boolean
    size: number
    axisThreshold: number
  }
  createSelectorQuery(): Query
  setData(patch: Partial<Layout>): void
  triggerEvent(name: string, detail: object): void
}

/**
 * Per-instance state. A new measurement invalidates callbacks from older layouts.
 */
export type ScrollSession = ScrollState & {
  pending: number[]
  lifecycle: {
    revision: number
    generation?: number
    timer?: ReturnType<typeof setTimeout>
    touch?: Contact
    hidden: boolean
    settings: string
  }
}

/**
 * Anchor of the last consumed sample and signed finger velocity in px/ms.
 */
type Contact = {
  id: number
  x: number
  y: number
  time: number
  velocity: number
  axis?: Handoff['axis']
}
