export function bindSurfaceMapping(surface: HTMLElement, refresh: () => void) {
  const start = 'onpointerdown' in surface ? 'pointerdown' : 'touchstart'

  surface.addEventListener(start, refresh)

  return () => surface.removeEventListener(start, refresh)
}
