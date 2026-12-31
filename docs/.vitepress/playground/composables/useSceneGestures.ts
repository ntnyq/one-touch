import { ref } from 'vue'
import type { ShallowRef } from 'vue'
import {
  createPreview,
  createTrack,
  initialView,
} from '../../../../examples/vanilla/playground.ts'
import {
  DRAWER_HEIGHT,
  GALLERY_IMAGE_NAMES,
} from '../constants/playgroundScenes'
import type { PlaygroundSceneKey } from '../types/playground'

export function useSceneGestures(
  scene: PlaygroundSceneKey,
  stageRef: Readonly<ShallowRef<HTMLDivElement | null>>,
) {
  /**
   * Preview offset and zoom relative to the fitted image.
   */
  const previewTransform = ref(initialView)
  /**
   * Fractional slide or drawer position during a drag.
   */
  const trackPosition = ref(0)
  /**
   * Suppress CSS transitions while following the pointer.
   */
  const isDragging = ref(false)
  /**
   * Last settled page or drawer position.
   */
  const settledIndex = ref(0)
  /**
   * Only the preview scene owns a zoom manager.
   */
  const previewController =
    scene === 'preview'
      ? createPreview(
          () => stageRef.value?.getBoundingClientRect() ?? new DOMRect(),
          transform => {
            previewTransform.value = transform
          },
        )
      : undefined
  /**
   * Horizontal paging and vertical drawer snapping share the same drag policy.
   */
  const trackController =
    scene === 'carousel' || scene === 'drawer'
      ? createTrack({
          axis: scene === 'carousel' ? 'x' : 'y',
          extent() {
            return scene === 'carousel'
              ? (stageRef.value?.clientWidth ?? 1)
              : DRAWER_HEIGHT
          },
          last: scene === 'carousel' ? GALLERY_IMAGE_NAMES.length - 1 : 1,
          render(nextPosition, isMoving) {
            trackPosition.value = nextPosition
            isDragging.value = isMoving

            if (!isMoving) {
              settledIndex.value = nextPosition
            }
          },
        })
      : undefined

  return {
    previewTransform,
    previewController,
    trackController,
    isDragging,
    trackPosition,
    settledIndex,
  }
}
