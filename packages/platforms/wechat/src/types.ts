import type { TouchEventLike } from '@one-touch/core'
import type {
  SCROLL_AXIS,
  HANDOFF_PHASE,
  HANDOFF_REASON,
  DECISION_TYPE,
  SYNC_MODE,
  FIT_MODE,
  SNAP_MODE,
  ANIMATION_TYPE,
  HANDOFF_MODE,
  MOTION,
  RENDER_MODE,
} from './constants.ts'
import type { Rect } from './motion/viewport.ts'

/**
 * Interpolation accepted by live and replayed animation commands.
 */
export type AnimationType = (typeof ANIMATION_TYPE)[keyof typeof ANIMATION_TYPE]

/**
 * Native motion recognizer selected by the gesture property.
 */
export type Motion = (typeof MOTION)[keyof typeof MOTION]

/**
 * Preferred renderer for a mounted surface.
 */
type RenderMode = (typeof RENDER_MODE)[keyof typeof RENDER_MODE]

/**
 * Translation in pixels, magnification and angle in degrees.
 * @property x - Horizontal translation in pixels.
 * @property y - Vertical translation in pixels.
 * @property scale - Magnification relative to fitted content.
 * @property rotation - Clockwise rotation in degrees.
 */
export type View = { x: number; y: number; scale: number; rotation: number }

/**
 * Coordinates and speed reported on release, in pixels and pixels/ms.
 */
export type Point = { x: number; y: number }

/**
 * Unconsumed finger displacement in client pixels, forwarded once per input frame.
 */
export type Handoff = {
  /**
   * Dominant axis chosen for the full contact.
   */
  axis: (typeof SCROLL_AXIS)[keyof typeof SCROLL_AXIS]
  /**
   * Positive toward the right or bottom, in pixels.
   */
  delta: number
  /**
   * Signed finger speed in pixels per millisecond.
   */
  velocity?: number
  /**
   * Only inertia samples start a new decay.
   */
  phase?: (typeof HANDOFF_PHASE)[keyof typeof HANDOFF_PHASE]
  /**
   * Source clock in milliseconds.
   */
  timeStamp?: number
  /**
   * Perpendicular input or excess at a translation bound.
   */
  reason: (typeof HANDOFF_REASON)[keyof typeof HANDOFF_REASON]
}

/**
 * Swipe direction is measured across the whole contact.
 */
export type Swipe = {
  /**
   * Release center in client pixels.
   */
  center: Point
  /**
   * Total finger displacement in pixels.
   */
  movement: Point
  /**
   * Signed velocity components in pixels per millisecond.
   */
  velocity: Point
  /**
   * Dominant direction across the whole contact.
   */
  direction: string
}

/**
 * Native touch event with the original platform phase.
 */
export type Touch = TouchEventLike & {
  type: string
  currentTarget?: { dataset?: { revision?: number } }
}

/**
 * Activation outcome shared by replay and both native input paths.
 * @property type - Activation, rejection or cancellation reported by the engine.
 * @property reason - Diagnostic explaining the decision.
 */
export type Decision = {
  type: (typeof DECISION_TYPE)[keyof typeof DECISION_TYPE]
  reason: string
}

/**
 * WXS and JS consume the same raw contacts and return either a swipe or a view.
 */
export type Advance = (
  state: object,
  event: Touch,
  data: object,
  gesture: Motion,
) =>
  | { swipe: Swipe }
  | { handoff?: Handoff; decision?: Decision }
  | {
      handoff?: Handoff
      decision?: Decision
      plan?: Plan
      view: View
      done: boolean
      cancelled: boolean
      move: boolean
    }
  | undefined

/**
 * A visibility or renderer change invalidates queued callbacks via revision.
 */
export type Surface = {
  getRelationNodes?(
    path: string,
  ): { routeTouch(source: Surface, event: Touch): void }[]
  renderer?: string
  applyAnimatedStyle?(
    selector: string,
    updater: () => Record<string, string>,
    options: { immediate: boolean; flush: 'sync' },
    callback: (result: { styleId: number }) => void,
  ): void
  clearAnimatedStyle?(selector: string, ids: number[]): void
  createSelectorQuery?(): {
    select(selector: string): { boundingClientRect(): unknown }
    exec(done: (rects: (Rect | null)[]) => void): void
  }
  data: ViewportOptions & {
    viewport?: Rect
    slotStyle?: string
    visible: boolean
    revision: number
    view: View
    preview: View | null
    useJs: boolean
    /**
     * Imperative pause is independent from the parent disabled property.
     */
    paused?: boolean
    /**
     * Mirror WXS moves to the logic layer even if move events are disabled.
     */
    syncState?: boolean
    /**
     * Explicit WXS synchronization policy overrides syncState.
     */
    syncMode?: (typeof SYNC_MODE)[keyof typeof SYNC_MODE]
    /**
     * Minimum time between periodic mirrors in milliseconds.
     * @default 50
     */
    syncInterval?: number
    /**
     * Positive lower limit on magnification.
     */
    minScale?: number
    /**
     * Positive upper limit on magnification.
     */
    maxScale?: number
    dragOnly: boolean
    /**
     * Minimum horizontal translation in pixels.
     */
    minX?: number
    /**
     * Maximum horizontal translation in pixels.
     */
    maxX?: number
    /**
     * Minimum vertical translation in pixels.
     */
    minY?: number
    /**
     * Maximum vertical translation in pixels.
     */
    maxY?: number
    /**
     * Continue translation with release velocity.
     * @default false
     */
    inertia?: boolean
    /**
     * Overscroll extent in pixels. Zero enforces hard limits.
     * @default 0
     */
    rebound?: number
    /**
     * Horizontal release targets in pixels.
     */
    snapX?: number[]
    /**
     * Vertical release targets in pixels.
     */
    snapY?: number[]
    /**
     * Restrict translation to the selected axis.
     */
    axis?: string
    /**
     * Allowed initial finger direction.
     */
    direction?: string
    /**
     * Maximum initial deviation in degrees.
     */
    maxAngle?: number
    /**
     * Activation distance in pixels.
     */
    minDistance?: number
    /**
     * Minimum average speed in pixels per millisecond.
     */
    minVelocity?: number
    /**
     * Minimum hold duration in milliseconds.
     */
    activationDelay?: number
    /**
     * Minimum simultaneous contact count.
     */
    minPointers?: number
    /**
     * Maximum simultaneous contact count.
     */
    maxPointers?: number
    /**
     * Minimum dominant displacement in pixels before choosing an axis.
     * @default 0
     */
    axisThreshold?: number
    /**
     * Forward perpendicular motion and overflow to the parent.
     * @default false
     */
    handoff?: boolean
    /**
     * Suppress input even after an imperative enable call.
     * @default false
     */
    disabled?: boolean
    /**
     * Send intermediate movement events to the host.
     * @default false
     */
    emitMove?: boolean
    /**
     * Recognizer selected for a transform surface. Draggable surfaces always pan.
     * @default 'transform'
     */
    gesture?: Motion
    /**
     * Preferred renderer, subject to host capabilities.
     * @default 'auto'
     */
    renderMode?: RenderMode
  }
  setData(patch: Partial<Surface['data']>, done?: () => void): void
  triggerEvent(name: string, detail: object): void
}

/**
 * Exponential coast or critically damped return along one pixel axis.
 */
type AxisPlan = { speed: number; duration: number; to: number; spring: boolean }

/**
 * Serializable release curve, sampled from elapsed milliseconds.
 */
export type Plan = {
  springOptions?: SpringOptions
  from: View
  duration: number
} & ({ x: AxisPlan; y: AxisPlan } | { target: View })

/**
 * Functions supplied by the same source as the WXS renderer.
 */
export type Engine = {
  advance: Advance
  sample: (plan: Plan, elapsed: number) => View
}

/**
 * Minimal Skyline API used by the animation driver.
 */
export type Worklet = {
  shared<T>(initial: T): { value: T }
  timing(
    to: number,
    options: { duration: number; easing: (progress: number) => number },
    done: (finished: boolean) => void,
  ): number
  runOnJS: (callback: () => void) => () => void
  cancelAnimation(clock: { value: number }): void
}

/**
 * Renderer state owned by a single attachment.
 */
export type Driver = {
  /**
   * Read the last displayed frame without stopping the clock.
   */
  read(): View | undefined
  draw(view: View): void
  play(plan: Plan, finish: (view: View) => void): void
  stop(): View | undefined
  dispose(): void
}

/**
 * Release speed cap in px/ms, sampling window in ms and per-ms velocity retention.
 */
export type InertiaOptions = {
  /**
   * Nonnegative release speed cap in pixels per millisecond.
   * @default 3
   */
  maxVelocity?: number
  /**
   * Maximum age of a release velocity sample in milliseconds.
   * @default 80
   */
  velocityWindow?: number
  /**
   * Fraction of velocity retained per millisecond, strictly between zero and one.
   * @default Math.exp(-0.005)
   */
  deceleration?: number
}

/**
 * Physical spring parameters in seconds-based units with a duration cap in ms.
 */
export type SpringOptions = {
  /**
   * Positive restoring force per unit displacement.
   * @default 400
   */
  stiffness?: number
  /**
   * Positive resistance proportional to velocity.
   * @default 40
   */
  damping?: number
  /**
   * Positive mass used to compute spring acceleration.
   * @default 1
   */
  mass?: number
  /**
   * Release duration in milliseconds. Explicit animateTo commands default to 300 ms.
   * @default 600
   */
  duration?: number
}

/**
 * Optional native gesture dependencies scoped to the closest group.
 */
export type GroupOptions = {
  /**
   * Unique identifier within the nearest gesture group. Omit for standalone input.
   */
  gestureId?: string
  /**
   * Higher values are considered first during arbitration.
   * @default 0
   */
  priority?: number
  /**
   * Ordered identifiers of recognizers that must yield before activation.
   */
  waitFor?: string[]
  /**
   * Members excluded even if simultaneous recognition was requested.
   */
  blocks?: string[]
  /**
   * Members allowed to activate together unless explicitly blocked.
   */
  simultaneousWith?: string[]
}

/**
 * Geometry and release properties shared by the renderer and replay.
 */
type ViewportOptions = GroupOptions & {
  /**
   * Scale content uniformly to contain or cover the viewport, or keep its original size.
   */
  fit?: (typeof FIT_MODE)[keyof typeof FIT_MODE]
  /**
   * Derive translation limits from the transformed content and measured viewport.
   * @default false
   */
  autoBounds?: boolean
  /**
   * Original content width in pixels. Zero uses the measured width.
   * @default 0
   */
  contentWidth?: number
  /**
   * Original content height in pixels. Zero uses the measured height.
   * @default 0
   */
  contentHeight?: number
  /**
   * Horizontal transform center in client pixels before measurement.
   */
  originX?: number
  /**
   * Vertical transform center in client pixels before measurement.
   */
  originY?: number
  /**
   * Allow rotation during a combined transform.
   * @default true
   */
  rotatable?: boolean
  /**
   * Elastic travel beyond the scale limits in magnification units.
   * @default 0
   */
  scaleRebound?: number
  /**
   * Release targets for rotation in degrees.
   */
  snapAngles?: number[]
  /**
   * Maximum angular distance to a snap target in degrees.
   * @default 0
   */
  snapTolerance?: number
  /**
   * Double-tap magnification. Zero disables double-tap zoom.
   * @default 0
   */
  doubleTapScale?: number
  /**
   * Speed sampling and decay settings for translation.
   */
  inertiaOptions?: InertiaOptions
  /**
   * Spring parameters for release and rebound.
   */
  springOptions?: SpringOptions
  /**
   * Policy for selecting a translation target on release.
   * @default 'nearest'
   */
  snapMode?: (typeof SNAP_MODE)[keyof typeof SNAP_MODE]
}

/**
 * Declarative motion properties, excluding internal render state.
 */
export type TransformOptions = Omit<
  Surface['data'],
  | 'viewport'
  | 'slotStyle'
  | 'visible'
  | 'revision'
  | 'view'
  | 'preview'
  | 'useJs'
  | 'paused'
  | 'dragOnly'
> & {
  /**
   * Minimum delay between movement notifications in milliseconds.
   * @default 16
   */
  moveInterval?: number
}

/**
 * Policy for forwarding displacement beyond a scroll boundary.
 */
export type HandoffMode = (typeof HANDOFF_MODE)[keyof typeof HANDOFF_MODE]
