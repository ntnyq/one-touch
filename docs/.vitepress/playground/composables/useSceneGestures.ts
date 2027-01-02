import { useResizeObserver } from '@vueuse/core'
import { ref } from 'vue'
import type { ShallowRef } from 'vue'
import {
  createPreview,
  initialView,
} from '../../../../examples/vanilla/playground.ts'
import {
  DRAWER_HEIGHT,
  GALLERY_IMAGE_NAMES,
} from '../constants/playgroundScenes'
import type { PlaygroundSceneKey } from '../types/playground'
import { useTrackGesture } from './useTrackGesture'

export function useSceneGestures(
  scene: PlaygroundSceneKey,
  stageRef: Readonly<ShallowRef<HTMLDivElement | null>>,
) {
  /**
   * Preview offset and zoom relative to the fitted image.
   */
  const previewTransform = ref(initialView)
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
          // The stage border lies outside the image's clipping rectangle.
          () =>
            stageRef.value?.querySelector('.preview')?.getBoundingClientRect()
            ?? new DOMRect(),
          transform => {
            previewTransform.value = transform
          },
        )
      : undefined

  if (previewController) {
    // A narrower stage can expose empty space at the previous pan limit.
    useResizeObserver(stageRef, () => {
      if (previewTransform.value.scale > 1) {
        previewController.commit()
        previewController.resize(previewTransform.value.scale)
      }
    })
  }

  /**
   * Horizontal paging and vertical drawer snapping share the same drag policy.
   */
  const track =
    scene === 'carousel' || scene === 'drawer'
      ? useTrackGesture(
          {
            axis: scene === 'carousel' ? 'x' : 'y',
            extent() {
              return scene === 'carousel'
                ? (stageRef.value?.clientWidth ?? 1)
                : DRAWER_HEIGHT
            },
            last: scene === 'carousel' ? GALLERY_IMAGE_NAMES.length - 1 : 1,
          },
          index => {
            settledIndex.value = index
          },
        )
      : {
          trackController: undefined,
          trackPosition: ref(0),
          isDragging: ref(false),
        }

  return {
    previewTransform,
    previewController,
    ...track,
    settledIndex,
  }
}
