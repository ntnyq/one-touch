import { Activity, Axis3D, GitCompareArrows, Workflow } from '@lucide/vue'

/**
 * Recognition diagnostics, host coordinates and plugin installation examples.
 */
export const DIAGNOSTIC_SCENES = [
  {
    key: 'intent',
    icon: Activity,
    group: 'groupTools',
    apis: [
      ['createPan', 'recognizers-pan#create-pan'],
      ['MotionEvent', 'motion-events#motion-event'],
      ['createRecorder', 'devtools#create-recorder'],
      ['inspectRecording', 'devtools#inspect-recording'],
    ],
  },
  {
    key: 'coordinates',
    icon: Axis3D,
    group: 'groupExtensions',
    apis: [
      ['createCanvasMapper', 'math-matrix#create-canvas-mapper'],
      ['multiplyMatrix', 'math-matrix#multiply-matrix'],
      ['invertMatrix', 'math-matrix#invert-matrix'],
      ['transformPoint', 'math-matrix#transform-point'],
    ],
  },
  {
    key: 'comparison',
    icon: GitCompareArrows,
    group: 'groupTools',
    apis: [
      ['createRecorder', 'devtools#create-recorder'],
      ['inspectRecording', 'devtools#inspect-recording'],
      ['createLogicalClock', 'manager#create-logical-clock'],
      ['createRaceRule', 'composition#create-race-rule'],
      ['createSimultaneousRule', 'composition#create-simultaneous-rule'],
    ],
  },
  {
    key: 'lifecycle',
    icon: Workflow,
    group: 'groupExtensions',
    apis: [
      ['definePlugin', 'plugin#define-plugin'],
      ['PluginContext', 'plugin-context#plugin-context'],
      ['PluginHooks', 'plugin-context#plugin-hooks'],
      ['validatePlugins', 'registrations#validate-plugins'],
      ['PluginInspection', 'registrations#plugin-inspection'],
      ['createManager', 'manager#create-manager'],
    ],
  },
] as const
