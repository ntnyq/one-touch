import {
  LucideActivity,
  LucideChartSpline,
  LucideClapperboard,
  LucideColumns3,
  LucideCrop,
  LucideFingerprint,
  LucideGalleryHorizontal,
  LucideGamepad2,
  LucideGanttChart,
  LucideGauge,
  LucideHand,
  LucideImage,
  LucideLassoSelect,
  LucideLayers,
  LucideLayoutTemplate,
  LucideListFilter,
  LucideListOrdered,
  LucideMap,
  LucideOrbit,
  LucidePanelBottom,
  LucidePanelsLeftRight,
  LucidePanelsTopLeft,
  LucidePenTool,
  LucidePuzzle,
  LucideRoute,
  LucideSlidersHorizontal,
  LucideSmartphone,
  LucideSpline,
  LucideTrash2,
  LucideWaypoints,
  LucideWorkflow,
} from '@lucide/vue'
import { DIAGNOSTIC_SCENES } from './diagnosticScenes'
import { EDITOR_SCENES } from './editorScenes'
import { INPUT_SCENES } from './inputScenes'
import { SURFACE_SCENES } from './surfaceScenes'

/**
 * Scenes rendered by the shared preview component.
 */
export const PLAYGROUND_SCENES = [
  {
    key: 'preview',
    group: 'groupBasic',
    icon: LucideImage,
  },
  {
    key: 'carousel',
    group: 'groupBasic',
    icon: LucideGalleryHorizontal,
  },
  {
    key: 'drawer',
    group: 'groupBasic',
    icon: LucidePanelBottom,
  },
  {
    key: 'swipe',
    group: 'groupBasic',
    icon: LucideTrash2,
  },
] as const

/**
 * Keep each extended example next to the public APIs it demonstrates.
 */
const INTERACTIVE_SCENES = [
  {
    key: 'motion',
    group: 'groupMotion',
    icon: LucideChartSpline,
    apis: [
      ['createInertia', 'physics#create-inertia'],
      ['createFriction', 'physics#create-friction'],
      ['createSpring', 'spring#create-spring'],
    ],
  },
  {
    key: 'ink',
    group: 'groupCanvas',
    icon: LucidePenTool,
    apis: [
      ['createStroke', 'ink#create-stroke'],
      ['getStrokeOutline', 'ink#get-stroke-outline'],
      ['hitTestStroke', 'ink#hit-test-stroke'],
      ['replayStroke', 'ink#replay-stroke'],
    ],
  },
  {
    key: 'board',
    group: 'groupEditing',
    icon: LucideColumns3,
    apis: [
      ['createBoardPreset', 'presets-sort#create-board-preset'],
      ['createTap', 'recognizers-press#create-tap'],
      ['createDropzone', 'sorting#create-dropzone'],
    ],
  },
  {
    key: 'crop',
    group: 'groupEditing',
    icon: LucideCrop,
    apis: [
      ['createImageCropPreset', 'presets-media#create-image-crop-preset'],
      ['createKeyboardDrag', 'accessibility#create-keyboard-drag'],
      ['createKeyboardResize', 'accessibility#create-keyboard-resize'],
    ],
  },
  {
    key: 'rules',
    group: 'groupRecognition',
    icon: LucideWorkflow,
    apis: [
      ['createSimultaneousRule', 'composition#create-simultaneous-rule'],
      ['createRaceRule', 'composition#create-race-rule'],
      ['createExclusiveRule', 'composition#create-exclusive-rule'],
      ['createSequenceRule', 'composition#create-sequence-rule'],
    ],
  },
  {
    key: 'path',
    group: 'groupRecognition',
    icon: LucideSpline,
    apis: [
      ['createPathGesture', 'recognizers-path#create-path-gesture'],
      ['createCircle', 'recognizers-path#create-circle'],
      ['getPathLength', 'path#get-path-length'],
    ],
  },
  {
    key: 'stars',
    group: 'groupCanvas',
    icon: LucideLassoSelect,
    apis: [
      ['createSpatialIndex', 'spatial#create-spatial-index'],
      ['createLasso', 'selection#create-lasso'],
      ['createSelection', 'selection#create-selection'],
    ],
  },
  {
    key: 'map',
    group: 'groupCanvas',
    icon: LucideMap,
    apis: [
      ['bindTrackpad', 'dom#bind-trackpad'],
      ['createCanvasPreset', 'presets-media#create-canvas-preset'],
      ['invertMatrix', 'math-matrix#invert-matrix'],
      ['transformPoint', 'math-matrix#transform-point'],
    ],
  },
  {
    key: 'nested',
    group: 'groupInput',
    icon: LucidePanelsTopLeft,
    apis: [
      ['createScroll', 'scroll#create-scroll'],
      ['createScrollInertia', 'scroll#create-scroll-inertia'],
      ['createNestedGesture', 'manager#create-nested-gesture'],
      ['createSession', 'core#create-session'],
    ],
  },
  {
    key: 'poster',
    group: 'groupEditing',
    icon: LucideLayoutTemplate,
    apis: [
      ['createAlignment', 'selection#create-alignment'],
      ['snapToGrid', 'snapping#snap-to-grid'],
      ['createGroupTransform', 'movement#create-group-transform'],
    ],
  },
  {
    key: 'plugin',
    group: 'groupExtensions',
    icon: LucidePuzzle,
    apis: [
      ['definePlugin', 'plugin#define-plugin'],
      ['event', 'plugin#event'],
      ['validatePlugins', 'registrations#validate-plugins'],
      ['createManager', 'manager#create-manager'],
    ],
  },
  {
    key: 'advanced',
    group: 'groupRecognition',
    icon: LucideFingerprint,
    apis: [
      [
        'createMultiFingerTransform',
        'recognizers-multiple#create-multi-finger-transform',
      ],
      [
        'createMultiFingerSwipe',
        'recognizers-multiple#create-multi-finger-swipe',
      ],
      ['createMultiFingerTap', 'recognizers-multiple#create-multi-finger-tap'],
      ['createFlick', 'recognizers-pan#create-flick'],
      ['createEdgeSwipe', 'recognizers-pan#create-edge-swipe'],
      ['createPanHold', 'recognizers-pan#create-pan-hold'],
      ['createLongPressZoom', 'recognizers-press#create-long-press-zoom'],
      ['createForcePress', 'recognizers-press#create-force-press'],
    ],
  },
  {
    key: 'timeline',
    group: 'groupMotion',
    icon: LucideGanttChart,
    apis: [
      ['createTimeline', 'animation#create-timeline'],
      ['sequence', 'animation#sequence'],
      ['parallel', 'animation#parallel'],
      ['delay', 'animation#delay'],
      ['repeat', 'animation#repeat'],
      ['createAnimationController', 'playback#create-animation-controller'],
      ['createTween', 'spring#create-tween'],
      ['createSpring', 'spring#create-spring'],
    ],
  },
  {
    key: 'constraints',
    group: 'groupCanvas',
    icon: LucideWaypoints,
    apis: [
      ['createPathDrag', 'movement#create-path-drag'],
      ['restrictLine', 'constraints#restrict-line'],
      ['restrictCircle', 'constraints#restrict-circle'],
      ['restrictCircumference', 'constraints#restrict-circumference'],
      ['restrictPolygon', 'constraints#restrict-polygon'],
      ['composeConstraints', 'constraints#compose-constraints'],
      ['snapToAngles', 'snapping#snap-to-angles'],
    ],
  },
  {
    key: 'joystick',
    group: 'groupMotion',
    icon: LucideGamepad2,
    apis: [
      ['createJoystick', 'controls#create-joystick'],
      ['createSpring2D', 'spring#create-spring2-d'],
      ['restrictCircle', 'constraints#restrict-circle'],
      ['createSession', 'core#create-session'],
    ],
  },
  {
    key: 'sort',
    group: 'groupEditing',
    icon: LucideListOrdered,
    apis: [
      ['createDragSortPreset', 'presets-sort#create-drag-sort-preset'],
      ['createAutoScroll', 'dom#create-auto-scroll'],
      ['createKeyboardSort', 'accessibility#create-keyboard-sort'],
      ['createAnnouncer', 'accessibility#create-announcer'],
    ],
  },
  {
    key: 'wheel',
    group: 'groupInput',
    icon: LucideListFilter,
    apis: [
      ['createSnap', 'viewport#create-snap'],
      ['createSpring', 'spring#create-spring'],
      ['bindTrackpad', 'dom#bind-trackpad'],
      ['createPan', 'recognizers-pan#create-pan'],
    ],
  },
  {
    key: 'range',
    group: 'groupInput',
    icon: LucideSlidersHorizontal,
    apis: [
      ['createRange', 'controls#create-range'],
      ['createSession', 'core#create-session'],
    ],
  },
  {
    key: 'adapters',
    group: 'groupExtensions',
    icon: LucideSmartphone,
    apis: [
      ['createTouchHandlers', 'miniprogram#create-touch-handlers'],
      [
        'createNativeTouchHandlers',
        'react-native#create-native-touch-handlers',
      ],
      ['createManager', 'manager#create-manager'],
      ['createPan', 'recognizers-pan#create-pan'],
    ],
  },
  {
    key: 'renderers',
    group: 'groupExtensions',
    icon: LucideLayers,
    apis: [
      ['createCanvasPreset', 'presets-media#create-canvas-preset'],
      ['transformPoint', 'math-matrix#transform-point'],
      ['createTransform', 'recognizers-transform#create-transform'],
    ],
  },
  {
    key: 'split',
    group: 'groupBasic',
    icon: LucidePanelsLeftRight,
    apis: [
      ['createSplitPanePreset', 'presets-layout#create-split-pane-preset'],
    ],
  },
  {
    key: 'dial',
    group: 'groupInput',
    icon: LucideGauge,
    apis: [
      ['createRotate', 'movement#create-rotate'],
      ['createPressRepeat', 'recognizers-press#create-press-repeat'],
      ['bindWheel', 'dom#bind-wheel'],
    ],
  },
  {
    key: 'processing',
    group: 'groupCanvas',
    icon: LucideRoute,
    apis: [
      ['smoothPath', 'path#smooth-path'],
      ['simplifyPath', 'path#simplify-path'],
      ['resamplePath', 'path#resample-path'],
      ['getClosestPoint', 'path#get-closest-point'],
      ['getPointAtLength', 'path#get-point-at-length'],
      ['getSignedArea', 'path#get-signed-area'],
    ],
  },
  {
    key: 'sandbox',
    group: 'groupMotion',
    icon: LucideOrbit,
    apis: [
      ['createBounce', 'physics#create-bounce'],
      ['createDecay', 'physics#create-decay'],
      ['getDecayTarget', 'physics#get-decay-target'],
      ['createFollow', 'spring#create-follow'],
    ],
  },
  ...EDITOR_SCENES,
  ...INPUT_SCENES,
  ...SURFACE_SCENES,
  ...DIAGNOSTIC_SCENES,
  {
    key: 'profiler',
    group: 'groupTools',
    icon: LucideActivity,
    apis: [
      ['createGestureProfiler', 'debugging#create-gesture-profiler'],
      ['createDebugger', 'debugging#create-debugger'],
    ],
  },
] as const

/**
 * Scene definitions shared by the toolbar and the scene directory.
 */
const SCENES = [
  ...PLAYGROUND_SCENES,
  ...INTERACTIVE_SCENES,
  {
    key: 'live',
    group: 'groupTools',
    icon: LucideHand,
  },
  {
    key: 'replay',
    group: 'groupTools',
    icon: LucideClapperboard,
  },
] as const

/**
 * Category order also determines the global arrow-key navigation order.
 */
const GROUP_ORDER = [
  'groupBasic',
  'groupRecognition',
  'groupEditing',
  'groupCanvas',
  'groupMotion',
  'groupInput',
  'groupExtensions',
  'groupTools',
] as const satisfies readonly (typeof SCENES)[number]['group'][]

/**
 * Keep a single source of truth for the directory and the active category.
 */
export const SCENE_GROUPS = GROUP_ORDER.map(key => ({
  key,
  scenes: SCENES.filter(scene => scene.group === key),
}))

/**
 * Preserve scene identity when switching between groups or following links.
 */
export const PLAYGROUND_TABS = SCENE_GROUPS.flatMap(group => group.scenes)

/**
 * Artwork filenames and translation keys in carousel order.
 */
export const GALLERY_IMAGE_NAMES = ['lake', 'coast', 'night'] as const
/**
 * Palette displayed in the expanded drawer.
 */
export const DRAWER_COLORS = [
  '#131946',
  '#566ecc',
  '#7dfae1',
  '#c3e3f7',
  '#ffcf80',
] as const
/**
 * Drawer travel in CSS pixels, excluding the visible handle.
 */
export const DRAWER_HEIGHT = 152
/**
 * Width of the delete action in CSS pixels.
 */
export const DELETE_ACTION_WIDTH = 88
