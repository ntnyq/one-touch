export const TILE_SIZE = 92
export const STAGE_HEIGHT = 260

export function fitTile(
  stage: { width: number; height: number },
  position: { x: number; y: number },
  scale: number,
  angle: number,
) {
  'worklet'

  const { width, height } = stage
  const { x, y } = position
  const extent =
    TILE_SIZE * (Math.abs(Math.cos(angle)) + Math.abs(Math.sin(angle)))
  const zoom = Math.min(scale, width / extent, height / extent)
  const size = extent * zoom
  const maxX = (width - size) / 2
  const maxY = (height - size) / 2

  return {
    x: Math.max(-maxX, Math.min(maxX, x)),
    y: Math.max(-maxY, Math.min(maxY, y)),
    scale: zoom,
  }
}
