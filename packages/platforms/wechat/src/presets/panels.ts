import { PRESET_DEFAULTS } from '../constants.ts'
import type { DraggableInstance } from '../instances.ts'

/**
 * Draggable child shared by the sheet and swipe cell templates.
 */
const DRAG_SELECTOR = '#drag'

/**
 * Sheet offsets are measured downwards from the initial visible height.
 */
type Panel = {
  data: {
    snapPoints: number[]
    initialIndex: number
    closeOnSwipe: boolean
    heights: number[]
    offsets: number[]
    index: number
    rightWidth: number
    open: boolean
    autoClose: boolean
    disabled: boolean
  }
  selectComponent(selector: string): DraggableInstance | undefined
  setData(
    patch: Partial<Panel['data']> & { height?: number; width?: number },
  ): void
  triggerEvent(name: string, detail: object): void
}

/**
 * Release can already be exactly on a stop, in which case no settle follows.
 */
type Position = { detail: { x: number; y: number; cancelled?: boolean } }

/**
 * Normalize heights before mapping them to the draggable's local coordinate system.
 */
function configureSheet(this: Panel) {
  const { snapPoints, initialIndex, closeOnSwipe } = this.data
  const heights = [
    ...new Set(snapPoints.filter(n => Number.isFinite(n) && n > 0)),
  ]

  heights.sort((a, b) => a - b)

  if (!heights.length) {
    heights.push(...PRESET_DEFAULTS.snapPoints)
  }

  const index = Math.max(
    0,
    Math.min(heights.length - 1, Math.floor(initialIndex) || 0),
  )
  const height = heights[index] ?? PRESET_DEFAULTS.snapPoints[0]
  const offsets = heights.map(value => height - value)

  if (closeOnSwipe) {
    offsets.unshift(height)
  }

  this.selectComponent(DRAG_SELECTOR)?.reset()
  this.setData({
    heights,
    index,
    height,
    offsets,
  })
}

/**
 * Report committed heights once, including an optional zero-height close stop.
 * @param event - Final vertical offset and cancellation flag from the draggable.
 */
function commitSheet(this: Panel, { detail }: Position) {
  const { offsets, heights, index, closeOnSwipe } = this.data
  const stop = offsets.indexOf(detail.y)
  const next = stop - Number(closeOnSwipe)

  if (detail.cancelled === true || stop < 0 || index === next) {
    return
  }

  this.setData({
    index: next,
  })

  if (next < 0) {
    this.triggerEvent('close', {})
  } else {
    this.triggerEvent('change', {
      index: next,
      height: heights[next],
    })
  }
}

/**
 * Keep the sheet handle and its slotted content on one vertical snap track.
 * @returns Native sheet component with snap positions and optional swipe dismissal.
 */
export function createBottomSheet() {
  return {
    properties: {
      snapPoints: Array,
      initialIndex: Number,
      closeOnSwipe: Boolean,
      disabled: Boolean,
    },
    data: {
      heights: [],
      offsets: [],
      index: 0,
      height: 0,
    },
    observers: {
      'snapPoints, initialIndex, closeOnSwipe': configureSheet,
    },
    lifetimes: {
      attached: configureSheet,
    },
    methods: {
      commitSheet,
    },
  }
}

/**
 * Update the open state only once the foreground reaches either endpoint.
 * @param event - Final horizontal offset and cancellation flag from the draggable.
 */
function commitCell(this: Panel, { detail }: Position) {
  const open = detail.x !== 0

  if (
    detail.cancelled === true
    || !this.data.offsets.includes(detail.x)
    || this.data.open === open
  ) {
    return
  }

  this.setData({
    open,
  })
  this.triggerEvent(open ? 'open' : 'close', {})
}

/**
 * Actions remain stationary while the default slot slides to the left.
 * @returns Native cell component with a sliding foreground and stationary actions.
 */
export function createSwipeCell() {
  return {
    options: {
      multipleSlots: true,
    },
    properties: {
      rightWidth: {
        type: Number,
        value: PRESET_DEFAULTS.rightWidth,
      },
      autoClose: {
        type: Boolean,
        value: true,
      },
      disabled: Boolean,
    },
    data: {
      open: false,
      width: PRESET_DEFAULTS.rightWidth,
      offsets: [-PRESET_DEFAULTS.rightWidth, 0],
    },
    observers: {
      rightWidth(this: Panel) {
        const value = this.data.rightWidth
        const width =
          Number.isFinite(value) && value > 0
            ? value
            : PRESET_DEFAULTS.rightWidth

        this.selectComponent(DRAG_SELECTOR)?.reset()
        this.setData({
          width,
          offsets: [-width, 0],
          open: false,
        })
      },
    },
    methods: {
      commitCell,
      close(this: Panel) {
        this.selectComponent(DRAG_SELECTOR)?.animateTo({
          x: 0,
        })
      },
      tapCell(this: Panel) {
        if (this.data.open && this.data.autoClose && !this.data.disabled) {
          this.selectComponent(DRAG_SELECTOR)?.animateTo({
            x: 0,
          })
        }
      },
    },
  }
}
