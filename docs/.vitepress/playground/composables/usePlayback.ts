import { usePreferredReducedMotion, useRafFn } from '@vueuse/core'
import { shallowRef } from 'vue'
import type { Ref } from 'vue'

export function usePlayback(duration: Readonly<Ref<number>>) {
  const elapsed = shallowRef(duration.value)
  const reduced = usePreferredReducedMotion()
  let start = 0
  const { pause, resume, isActive } = useRafFn(
    () => {
      elapsed.value = Math.min(duration.value, performance.now() - start)

      if (elapsed.value >= duration.value) {
        pause()
      }
    },
    {
      immediate: false,
    },
  )

  function seek(time: number) {
    pause()
    elapsed.value = time
  }

  function play() {
    start =
      performance.now() - (elapsed.value >= duration.value ? 0 : elapsed.value)
    resume()
  }

  function restart() {
    if (reduced.value === 'reduce') {
      seek(duration.value)
    } else {
      seek(0)
      play()
    }
  }

  return {
    elapsed,
    isActive,
    pause,
    play,
    seek,
    restart,
  }
}
