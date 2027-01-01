import { PRESET_DEFAULTS } from '../constants.ts'
import type { TransformInstance } from '../instances.ts'
import type { Point, Touch } from '../types.ts'

/**
 * Image preview child used to reset and inspect the current zoom.
 */
const PHOTO_SELECTOR = '#photo'

/**
 * Each gallery owns its selection and the current single-contact origin.
 */
type Gallery = {
  data: {
    images: string[]
    circular?: boolean
    current: number
    index: number
    swipeToClose: boolean
    disabled: boolean
  }
  origin?: Point & { index: number }
  selectComponent(selector: string): TransformInstance | undefined
  setData(patch: {
    index?: number
    imageWidth?: number
    imageHeight?: number
  }): void
  triggerEvent(event: string, detail: { current: number; delta?: number }): void
}

/**
 * Keep selection valid when the parent replaces or shortens the image list.
 * @param host - Image gallery whose selection may change.
 * @param requested - Zero-based image index, clamped to the available range.
 * @param notify - Whether to report the selection change to the parent.
 */
function selectImage(host: Gallery, requested: number, notify: boolean) {
  const index = Math.max(
    0,
    Math.min(host.data.images.length - 1, Math.floor(requested) || 0),
  )

  if (index === host.data.index) {
    return
  }

  host.selectComponent(PHOTO_SELECTOR)?.reset()
  host.setData({
    index,
  })

  if (notify) {
    host.triggerEvent('change', {
      current: index,
    })
  }
}

/**
 * Discard the saved swipe origin before tracking another contact.
 */
function clearOrigin(this: Gallery) {
  delete this.origin
}

/**
 * Track single-contact swipes at the initial scale.
 * @param event - Native touch start.
 */
function startSwipe(this: Gallery, event: Touch) {
  clearOrigin.call(this)
  const point = event.touches[0]

  if (
    !this.data.disabled
    && point
    && event.touches.length === 1
    && (this.selectComponent(PHOTO_SELECTOR)?.getTransform().scale ?? 1) <= 1
  ) {
    this.origin = {
      index: this.data.index,
      x: point.clientX,
      y: point.clientY,
    }
  }
}

/**
 * Page from an unscaled image or dismiss it with a downward swipe.
 * @param event - Touch end containing the final swipe coordinates.
 */
function finishSwipe(this: Gallery, event: Touch) {
  const origin = this.origin

  clearOrigin.call(this)
  const end = event.changedTouches[0]

  if (!origin || !end || event.touches.length || this.data.disabled) {
    return
  }

  const x = end.clientX - origin.x
  const y = end.clientY - origin.y

  if (Math.max(Math.abs(x), Math.abs(y)) < PRESET_DEFAULTS.distance) {
    return
  }

  const { index, images, swipeToClose } = this.data

  if (Math.abs(y) > Math.abs(x)) {
    if (y > 0 && swipeToClose) {
      this.triggerEvent('close', {
        current: index,
      })
    }

    return
  }

  pageImage(this, x, index, images.length)
}

/**
 * Forward outward swipes at either end to the parent.
 * @param host - Gallery receiving the swipe.
 * @param x - Signed horizontal displacement in pixels.
 * @param index - Current zero-based image index.
 * @param count - Number of images available.
 */
function pageImage(host: Gallery, x: number, index: number, count: number) {
  const next = index + (x < 0 ? 1 : -1)

  if (next < 0 || next >= count) {
    host.triggerEvent('handoff', {
      current: index,
      delta: x,
    })
  } else {
    selectImage(host, next, true)
  }
}

/**
 * Use native paging for the carousel and a bounded transform for the preview.
 * @param preview - Enable focal zoom and vertical dismissal.
 * @returns Native component definition for the requested gallery mode.
 */
export function createGallery(preview: boolean) {
  return {
    properties: {
      images: Array,
      current: Number,
      disabled: Boolean,
      ...(preview
        ? {
            swipeToClose: Boolean,
            maxScale: {
              type: Number,
              value: PRESET_DEFAULTS.maxScale,
            },
            doubleTapScale: {
              type: Number,
              value: PRESET_DEFAULTS.doubleTapScale,
            },
          }
        : {
            circular: Boolean,
          }),
    },
    data: {
      index: 0,
      imageWidth: 0,
      imageHeight: 0,
    },
    observers: {
      'images, current'(this: Gallery) {
        clearOrigin.call(this)
        selectImage(this, this.data.current, false)
      },
    },
    lifetimes: {
      detached: clearOrigin,
    },
    pageLifetimes: {
      hide: clearOrigin,
    },
    methods: {
      measureImage,
      finishCarousel,
      changePage(
        this: Gallery,
        event: { detail: { current: number; source: string } },
      ) {
        if (!this.data.disabled && event.detail.source === 'touch') {
          selectImage(this, event.detail.current, true)
        }
      },
      startSwipe,
      finishSwipe,
      clearOrigin,
    },
  }
}

/**
 * Ignore stale load events after a page change.
 * @param event - Image load dimensions and source URL of the reporting element.
 */
function measureImage(
  this: Gallery,
  event: {
    detail: { width: number; height: number }
    currentTarget: { dataset: { src: string } }
  },
) {
  if (this.data.images[this.data.index] === event.currentTarget.dataset.src) {
    this.setData({
      imageWidth: event.detail.width,
      imageHeight: event.detail.height,
    })
  }
}

/**
 * Native swiper owns page changes. Report only outward motion at an edge.
 * @param event - Touch end used to detect an outward swipe.
 */
function finishCarousel(this: Gallery, event: Touch) {
  const origin = this.origin

  clearOrigin.call(this)
  const end = event.changedTouches[0]

  if (!origin || !end || this.data.disabled || this.data.circular === true) {
    return
  }

  const x = end.clientX - origin.x

  if (
    Math.abs(x) >= PRESET_DEFAULTS.distance
    && Math.abs(x) >= Math.abs(end.clientY - origin.y)
    && (x > 0
      ? origin.index === 0
      : origin.index === this.data.images.length - 1)
  ) {
    this.triggerEvent('handoff', {
      current: origin.index,
      delta: x,
    })
  }
}
