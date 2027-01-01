import type { Point } from 'one-touch'

/**
 * Preserve browser shortcuts and IME input. Some layouts need Shift for plus.
 * @param event - Key press on a scene control.
 * @returns Whether the scene can process the key.
 */
export function isPlainKey(event: KeyboardEvent) {
  return (
    !event.defaultPrevented
    && !event.isComposing
    && !event.ctrlKey
    && !event.metaKey
    && !event.altKey
    && (!event.shiftKey || event.key === '+')
  )
}

/**
 * Move a preview or simulated contact by 32 CSS pixels per arrow press.
 * @param key - Browser key value.
 * @returns A signed displacement for arrows, otherwise undefined.
 */
export function getArrowDelta(key: string): Point | undefined {
  const x = Number(key === 'ArrowRight') - Number(key === 'ArrowLeft')
  const y = Number(key === 'ArrowDown') - Number(key === 'ArrowUp')

  if (x || y) {
    return {
      x: x * 32,
      y: y * 32,
    }
  }

  return undefined
}

/**
 * Let the scene toolbar wrap and the carousel clamp the requested index.
 * @param key - Browser key value.
 * @param index - Current zero-based position.
 * @param last - Last available index.
 * @returns Requested position or undefined for unrelated keys.
 */
export function getNavigationIndex(key: string, index: number, last: number) {
  switch (key) {
    case 'ArrowLeft':
      return index - 1
    case 'ArrowRight':
      return index + 1
    case 'Home':
      return 0
    case 'End':
      return last
    default:
      return undefined
  }
}
