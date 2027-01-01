import type { Point, Rect } from '@one-touch/math'
import type { OVERLAP } from './constants.ts'

/**
 * Velocity curve near either end of a scrollable axis.
 */
export interface EdgeScrollOptions {
  /**
   * Active distance from the edge.
   * @default 60
   */
  threshold?: number
  /**
   * Maximum units per second.
   * @default 800
   */
  maxSpeed?: number
  /**
   * Positive curve exponent.
   * @default 2
   */
  acceleration?: number
}

/**
 * Activate one edge or two adjacent edges.
 */
export interface ResizeEdges {
  /**
   * Move the left edge.
   */
  left?: boolean
  /**
   * Move the top edge.
   */
  top?: boolean
  /**
   * Move the right edge.
   */
  right?: boolean
  /**
   * Move the bottom edge.
   */
  bottom?: boolean
}

/**
 * Constraints applied to an axis-aligned selection.
 */
export interface ResizeOptions {
  /**
   * Handle selected on press.
   */
  edges: ResizeEdges
  /**
   * Lower limits per dimension.
   * @default 0
   */
  minSize?: Partial<Pick<Rect, 'width' | 'height'>>
  /**
   * Upper limits per dimension.
   * @default Infinity
   */
  maxSize?: Partial<Pick<Rect, 'width' | 'height'>>
  /**
   * Outer container in the selection's coordinates.
   */
  bounds?: Rect
  /**
   * Width divided by height. Omit for independent axes.
   */
  aspectRatio?: number
  /**
   * Size increments per axis. Zero disables snapping.
   */
  grid?: Partial<Point>
}

/**
 * Drag geometry in one coordinate space.
 */
export interface DropEvent<T> {
  /**
   * Application payload.
   */
  item: T
  /**
   * Current pointer position.
   */
  pointer: Point
  /**
   * Current dragged rectangle.
   */
  rect: Rect
  /**
   * Measured destination rectangle.
   */
  target: Rect
}

/**
 * Destination eligibility, geometry and callbacks.
 */
export interface DropzoneOptions<T> {
  /**
   * Measure on each hit test, including release.
   */
  getRect: () => Rect
  /**
   * Reject incompatible items or disabled targets.
   */
  accept?: (item: T) => boolean
  /**
   * Larger values win, then later registrations.
   * @default 0
   */
  priority?: number
  /**
   * Built-in test, minimum fraction of dragged area, or custom predicate.
   * @default 'pointer'
   */
  overlap?:
    | (typeof OVERLAP)[keyof typeof OVERLAP]
    | number
    | ((event: DropEvent<T>) => boolean)
  /**
   * First matching frame.
   */
  onEnter?: (event: DropEvent<T>) => void
  /**
   * Each matching update.
   */
  onMove?: (event: DropEvent<T>) => void
  /**
   * Exit, removal or cancellation with the last matching frame.
   */
  onLeave?: (event: DropEvent<T>) => void
  /**
   * Exclusive commit on successful release.
   */
  onDrop?: (event: DropEvent<T>) => void
}
/**
 * Translation constraints in the drag coordinate system.
 */
export interface MoveOptions {
  /**
   * Container that must contain the initial rectangle.
   */
  bounds?: Rect
  /**
   * Top-left position increments from the coordinate origin. Zero disables an axis.
   * @default { x: 0, y: 0 }
   */
  grid?: Partial<Point>
}

/**
 * Fixed pivot and display snapping for one rotation gesture.
 */
export interface RotateOptions {
  /**
   * Pivot in pointer coordinates.
   */
  center: Point
  /**
   * Preferred clockwise orientations in degrees.
   * @default []
   */
  snapAngles?: readonly number[]
  /**
   * Inclusive snap radius in degrees from zero to 180.
   * @default 5
   */
  snapTolerance?: number
}

/**
 * Marquee hit testing.
 */
export interface SelectionOptions {
  /**
   * Require complete containment including the boundary.
   * @default false
   */
  readonly contain?: boolean
}

/**
 * Magnetic alignment of edges and centers.
 */
export interface AlignmentOptions {
  /**
   * Inclusive maximum displacement per axis in local units.
   * @default 5
   */
  readonly tolerance?: number
}

/**
 * Linear list ordering.
 */
export interface SortableOptions {
  /**
   * Compare horizontal positions instead of vertical positions.
   * @default false
   */
  readonly horizontal?: boolean
}

/**
 * Circular control in local coordinates.
 */
export interface JoystickOptions {
  /**
   * Maximum displacement in local units.
   */
  readonly radius: number
  /**
   * Inactive radius in the same units, strictly below radius.
   * @default 0
   */
  readonly deadZone?: number
}

/**
 * Inclusive slider bounds.
 */
export interface RangeOptions {
  /**
   * Value at the beginning of the track.
   */
  readonly min: number
  /**
   * Value at the end of the track.
   */
  readonly max: number
  /**
   * Increment from min, zero for continuous movement.
   * @default 0
   */
  readonly step?: number
}
