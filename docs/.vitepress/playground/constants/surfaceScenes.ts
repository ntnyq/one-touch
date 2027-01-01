import { PenTool, Maximize2, LocateFixed, Grid2X2 } from '@lucide/vue'

/**
 * Pen, canvas and keyboard examples with their public entry points.
 */
export const SURFACE_SCENES = [
  {
    key: 'stylus',
    icon: PenTool,
    group: 'groupInput',
    apis: [
      ['TouchPoint', 'core#touch-point'],
      ['createSession', 'core#create-session'],
      ['createRecorder', 'devtools#create-recorder'],
      ['bindHover', 'dom#bind-hover'],
    ],
  },
  {
    key: 'infinite',
    icon: Maximize2,
    group: 'groupCanvas',
    apis: [
      ['createAutoScroll', 'edge-scroll#create-auto-scroll'],
      ['createEdgeVelocity', 'edge-scroll#create-edge-velocity'],
      ['createSession', 'core#create-session'],
    ],
  },
  {
    key: 'spatial',
    icon: LocateFixed,
    group: 'groupCanvas',
    apis: [
      ['createSpatialIndex', 'spatial#create-spatial-index'],
      ['SpatialIndex', 'spatial#spatial-index'],
      ['createSession', 'core#create-session'],
    ],
  },
  {
    key: 'grid',
    icon: Grid2X2,
    group: 'groupExtensions',
    apis: [
      ['createFocusManager', 'accessibility#create-focus-manager'],
      ['createKeyboardNavigation', 'accessibility#create-keyboard-navigation'],
      ['createAnnouncer', 'accessibility#create-announcer'],
      ['createReducedMotion', 'accessibility#create-reduced-motion'],
      ['bindGesture', 'dom#bind-gesture'],
    ],
  },
] as const
