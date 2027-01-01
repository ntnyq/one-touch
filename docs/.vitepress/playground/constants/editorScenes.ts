import {
  LucidePanelLeftOpen,
  LucideFlaskConical,
  LucideScaling,
  LucideFolderInput,
} from '@lucide/vue'

/**
 * Navigation, test bench and object editing API links.
 */
export const EDITOR_SCENES = [
  {
    key: 'edge',
    group: 'groupRecognition',
    icon: LucidePanelLeftOpen,
    apis: [
      ['createEdgePan', 'recognizers-pan#create-edge-pan'],
      ['createPan', 'recognizers-pan#create-pan'],
      ['createExclusiveRule', 'composition#create-exclusive-rule'],
      ['createSpring', 'spring#create-spring'],
    ],
  },
  {
    key: 'bench',
    group: 'groupTools',
    icon: LucideFlaskConical,
    apis: [
      ['createPluginTester', 'test-utils#create-plugin-tester'],
      ['createTestClock', 'test-utils#create-test-clock'],
      ['createRaceRule', 'composition#create-race-rule'],
    ],
  },
  {
    key: 'transform',
    group: 'groupEditing',
    icon: LucideScaling,
    apis: [
      ['createMove', 'movement#create-move'],
      ['createResize', 'movement#create-resize'],
      ['createRotate', 'movement#create-rotate'],
      ['snapToGuides', 'snapping#snap-to-guides'],
      ['snapToAnchors', 'snapping#snap-to-anchors'],
      ['composeTransform', 'math-matrix#compose-transform'],
      ['transformRect', 'math-matrix#transform-rect'],
    ],
  },
  {
    key: 'dropzone',
    group: 'groupEditing',
    icon: LucideFolderInput,
    apis: [
      ['createDropzone', 'sorting#create-dropzone'],
      ['getIntersectionArea', 'math-rect#get-intersection-area'],
    ],
  },
] as const
