import type { GestureFrame, TouchPoint } from 'one-touch/core'
import { shallowRef, useTemplateRef } from 'vue'
import { mapArtworkPoint } from '../utils/artwork'

export function useContactPlot() {
  const canvas = useTemplateRef<SVGSVGElement>('canvas')
  const paths = shallowRef(new Map<number, TouchPoint[]>())
  const elapsed = shallowRef(0)
  const active = shallowRef(false)

  function clear() {
    paths.value = new Map()
    elapsed.value = 0
  }

  function mapPoint(point: { x: number; y: number }) {
    return canvas.value ? mapArtworkPoint(point, canvas.value) : point
  }

  function plot(frame: GestureFrame) {
    if (frame.isFirst) {
      clear()
    }

    active.value = !frame.isLast
    elapsed.value = Math.round(frame.duration)
    const next = new Map(paths.value)

    for (const point of frame.points) {
      const path = next.get(point.id) ?? []

      next.set(point.id, [...path.slice(-119), point])
    }

    paths.value = next
  }

  return {
    canvas,
    paths,
    elapsed,
    active,
    clear,
    mapPoint,
    plot,
  }
}
