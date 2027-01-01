import {
  PRESET_DEFAULTS,
  MOTION,
  RENDER_MODE,
  VIEW_DEFAULTS,
} from './constants.ts'
import type { Surface } from './types.ts'

/**
 * Resolve the event prefix and ignore unsupported gesture names.
 * @param host - Mounted drag or transform component.
 * @returns Resolved motion name used to select component events.
 */
export function getGesture(host: Surface) {
  const { gesture, dragOnly } = host.data

  if (dragOnly) {
    return MOTION.pan
  }

  return gesture && Object.values(MOTION).includes(gesture)
    ? gesture
    : MOTION.transform
}

/**
 * Define properties shared by the JS and WXS paths.
 * @param dragOnly - Restrict the surface to single-finger translation.
 * @returns Native property descriptors for the requested surface mode.
 */
export function createSurfaceOptions(dragOnly: boolean) {
  return {
    properties: {
      gestureId: String,
      priority: Number,
      waitFor: Array,
      blocks: Array,
      simultaneousWith: Array,
      inertiaOptions: Object,
      springOptions: Object,
      snapMode: String,
      minX: null,
      maxX: null,
      minY: null,
      maxY: null,
      axis: String,
      direction: String,
      maxAngle: null,
      minDistance: Number,
      minVelocity: Number,
      activationDelay: Number,
      minPointers: Number,
      maxPointers: Number,
      handoff: Boolean,
      axisThreshold: Number,
      inertia: Boolean,
      rebound: Number,
      snapX: Array,
      snapY: Array,
      disabled: Boolean,
      ...createRenderProperties(),
      ...(dragOnly ? {} : createTransformProperties()),
    },
    data: {
      dragOnly,
      visible: true,
      paused: false,
      revision: 0,
      useJs: false,
      preview: null,
      view: {
        x: 0,
        y: 0,
        scale: VIEW_DEFAULTS.scale,
        rotation: 0,
      },
    },
  }
}

/**
 * Create fresh property descriptors for transform surfaces only.
 * @returns Transform-specific native properties and their initial values.
 */
function createTransformProperties() {
  return {
    gesture: {
      type: String,
      value: MOTION.transform,
    },
    fit: String,
    autoBounds: Boolean,
    contentWidth: Number,
    contentHeight: Number,
    scaleRebound: Number,
    snapAngles: Array,
    snapTolerance: Number,
    doubleTapScale: Number,
    minScale: null,
    maxScale: null,
    originX: null,
    originY: null,
    rotatable: {
      type: Boolean,
      value: VIEW_DEFAULTS.rotatable,
    },
  }
}

/**
 * Control rendering and notification frequency independently.
 * @returns Native rendering properties and their default modes.
 */
function createRenderProperties() {
  return {
    renderMode: {
      type: String,
      value: RENDER_MODE.auto,
    },
    emitMove: Boolean,
    syncState: Boolean,
    syncMode: String,
    syncInterval: {
      type: Number,
      value: PRESET_DEFAULTS.syncInterval,
    },
    moveInterval: {
      type: Number,
      value: VIEW_DEFAULTS.moveInterval,
    },
  }
}
