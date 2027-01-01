import { ScanSearch, Hand, Blend, MousePointerClick } from '@lucide/vue'

/**
 * Input scenes grouped by the interaction being demonstrated.
 */
export const INPUT_SCENES = [
  {
    key: 'zoom',
    icon: ScanSearch,
    group: 'groupRecognition',
    apis: [
      ['createDoubleTapPan', 'recognizers-press#create-double-tap-pan'],
      ['createMultiTap', 'recognizers-press#create-multi-tap'],
      ['createLongPressZoom', 'recognizers-press#create-long-press-zoom'],
      ['createExclusiveRule', 'composition#create-exclusive-rule'],
      ['createTransformMapper', 'viewport#create-transform-mapper'],
    ],
  },
  {
    key: 'shortcuts',
    icon: Hand,
    group: 'groupRecognition',
    apis: [
      ['createTwoFingerTap', 'recognizers-transform#create-two-finger-tap'],
      [
        'createMultiFingerMultiTap',
        'recognizers-multiple#create-multi-finger-multi-tap',
      ],
      [
        'createMultiFingerLongPress',
        'recognizers-multiple#create-multi-finger-long-press',
      ],
      ['createMultiFingerPan', 'recognizers-multiple#create-multi-finger-pan'],
      [
        'createMultiFingerSwipe',
        'recognizers-multiple#create-multi-finger-swipe',
      ],
      ['createMultiFingerTap', 'recognizers-multiple#create-multi-finger-tap'],
    ],
  },
  {
    key: 'continuity',
    icon: Blend,
    group: 'groupCanvas',
    apis: [
      ['createTransform', 'recognizers-transform#create-transform'],
      ['createSession', 'core#create-session'],
      ['createManager', 'manager#create-manager'],
    ],
  },
  {
    key: 'browser',
    icon: MousePointerClick,
    group: 'groupInput',
    apis: [
      ['bindGesture', 'dom#bind-gesture'],
      ['consumeScroll', 'dom#consume-scroll'],
      ['bindHover', 'dom#bind-hover'],
      ['BindGestureOptions', 'dom-types#bind-gesture-options'],
    ],
  },
] as const
