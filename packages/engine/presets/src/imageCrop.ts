import { createResize } from '@one-touch/interactions'
import type { ResizeOptions } from '@one-touch/interactions'
import type { PluginRegistration } from '@one-touch/manager'
import { containsPoint } from '@one-touch/math'
import type { Rect, Point } from '@one-touch/math'
import { clamp } from '@one-touch/physics'
import { createPan } from '@one-touch/recognizers'
import { EDIT_DEFAULTS } from './constants.ts'
import { getPanOrigin, createPresetManager } from './utils.ts'
import type { HookArguments, PanHooks } from './utils.ts'

/**
 * Crop constraints expressed in source image pixels.
 */
type CropOptions = Pick<
  ResizeOptions,
  'aspectRatio' | 'minSize' | 'maxSize' | 'grid'
> & {
  /**
   * Visible image bounds in the mapped input space.
   */
  bounds: Rect
  /**
   * Starting crop, contained by bounds and satisfying size and ratio limits.
   */
  initial: Rect
  /**
   * Distance inside an edge that activates its handle. Zero allows moving only.
   * @default 12
   */
  handleSize?: number
  /**
   * Render the crop rectangle and whether the gesture has settled.
   */
  render: (rect: Rect, settled: boolean) => void
}

/**
 * Freeze constraints and reject an invalid starting selection at setup.
 * @param options - Source rectangle and sizing policy.
 * @returns Resize constraints shared by the eight handles.
 */
function getConstraints(options: CropOptions) {
  const {
    initial,
    aspectRatio,
    handleSize = EDIT_DEFAULTS.crop.handleSize,
  } = options
  const minSize = {
    width: EDIT_DEFAULTS.crop.minSize,
    height: EDIT_DEFAULTS.crop.minSize,
    ...options.minSize,
  }
  const constraints = {
    bounds: {
      ...options.bounds,
    },
    minSize,
    maxSize: {
      ...options.maxSize,
    },
    grid: {
      ...options.grid,
    },
    ...(aspectRatio === undefined
      ? {}
      : {
          aspectRatio,
        }),
  }

  if (
    !Number.isFinite(handleSize)
    || handleSize < 0
    || minSize.width <= 0
    || minSize.height <= 0
  ) {
    throw new RangeError('Invalid crop handle or minimum size')
  }

  assertSelection(initial, constraints)

  return constraints
}

/**
 * Validate initial geometry without requiring it to fall on the resize grid.
 * @param initial - Selection in source pixels.
 * @param constraints - Size and ratio limits applied to each handle.
 */
function assertSelection(
  initial: Rect,
  constraints: ReturnType<typeof getConstraints>,
) {
  const { width, height } = initial
  const { minSize, aspectRatio } = constraints
  const check = createResize({
    ...constraints,
    edges: {
      bottom: true,
      right: true,
    },
  })

  // A zero movement checks the bounds. A valid initial crop may be off-grid.
  check(initial, {
    x: 0,
    y: 0,
  })

  if (
    width < minSize.width
    || height < minSize.height
    || width > (constraints.maxSize.width ?? Infinity)
    || height > (constraints.maxSize.height ?? Infinity)
  ) {
    throw new RangeError('Invalid initial crop size')
  }

  // Allow a few rounding units when deriving a width from a fractional ratio.
  if (
    aspectRatio !== undefined
    && Math.abs(width - height * aspectRatio)
      > Number.EPSILON * Math.max(width, 1) * 4
  ) {
    throw new RangeError('Invalid initial crop ratio')
  }
}

/**
 * Resolve the pressed handle once. Keep an interior move area on small crops.
 * @param current - Last committed rectangle.
 * @param origin - Initial contact in image space.
 * @param handle - Hit distance inside the selection.
 * @param constraints - Validated image limits.
 * @returns A projection for this drag or undefined outside the crop.
 */
function selectCropAction(
  current: Rect,
  origin: Point,
  handle: number,
  constraints: ReturnType<typeof getConstraints>,
) {
  if (!containsPoint(current, origin)) {
    return undefined
  }

  const { x, y, width, height } = current
  // Reserve the middle third for movement even when both handle bands would overlap.
  const horizontal = Math.min(handle, width / 3)
  const vertical = Math.min(handle, height / 3)
  const edges = {
    left: origin.x - x < horizontal,
    right: x + width - origin.x < horizontal,
    top: origin.y - y < vertical,
    bottom: y + height - origin.y < vertical,
  }

  if (Object.values(edges).some(Boolean)) {
    const resize = createResize({
      ...constraints,
      edges,
    })

    return (movement: Point) => resize(current, movement).rect
  }

  const { bounds } = constraints

  return (movement: Point) => ({
    x: clamp(x + movement.x, bounds.x, bounds.x + bounds.width - width),
    y: clamp(y + movement.y, bounds.y, bounds.y + bounds.height - height),
    width,
    height,
  })
}

/**
 * Move or resize a crop in image coordinates without mutating image data.
 * @param options - Image bounds, initial crop, handle policy and renderer.
 * @param settings - Map client positions to source pixels before recognition.
 * @returns A manager preserving the last released selection across drags.
 * @example
 * ```typescript
 * import { createImageCropPreset } from 'one-touch/presets'
 * const crop = createImageCropPreset({
 *   bounds:{x:0,y:0,width:800,height:600},
 *   initial:{x:100,y:50,width:400,height:400},aspectRatio:1,render:console.log,
 * })
 * crop.destroy()
 * ```
 */
export function createImageCropPreset<
  const P extends readonly PluginRegistration[] = readonly [],
>(options: CropOptions, ...settings: HookArguments<P, PanHooks<P>>) {
  const { render, handleSize = EDIT_DEFAULTS.crop.handleSize } = options
  const constraints = getConstraints(options)
  let current = {
    ...options.initial,
  }
  let project: ReturnType<typeof selectCropAction>

  return createPresetManager(createPan(), settings[0] ?? {}, {
    onPanStart(event) {
      project = selectCropAction(
        current,
        getPanOrigin(event),
        handleSize,
        constraints,
      )
    },
    onPan({ movement }) {
      if (project) {
        render(project(movement), false)
      }
    },
    onPanEnd({ movement }) {
      if (!project) {
        return
      }

      current = project(movement)
      project = undefined
      render(
        {
          ...current,
        },
        true,
      )
    },
    onPanCancel() {
      if (!project) {
        return
      }

      project = undefined
      render(
        {
          ...current,
        },
        true,
      )
    },
  })
}
