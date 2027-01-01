import { ref } from 'vue'
import { createTrack } from '../../../../examples/vanilla/playground.ts'

type TrackOptions = Omit<Parameters<typeof createTrack>[0], 'render'>

export function useTrackGesture(
  options: TrackOptions,
  onSettled: (index: number) => void,
) {
  const trackPosition = ref(0)
  const isDragging = ref(false)
  const trackController = createTrack({
    ...options,
    render(position, dragging) {
      trackPosition.value = position
      isDragging.value = dragging

      if (!dragging) {
        onSettled(position)
      }
    },
  })

  return {
    trackController,
    trackPosition,
    isDragging,
  }
}
