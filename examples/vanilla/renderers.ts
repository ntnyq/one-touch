import { createGesture } from 'one-touch'
import type { Point } from 'one-touch'
import type { GestureTarget } from 'one-touch/dom'
import { mountSurface } from './mountSurface.ts'

export function mountPixiDrag(
  canvas: GestureTarget & {
    getBoundingClientRect(): {
      left: number
      top: number
      width: number
      height: number
    }
  },
  screen: { width: number; height: number },
  sprite: {
    parent: { toLocal(point: Point): Point }
    position: { set(x: number, y: number): void }
    x: number
    y: number
  },
  render?: () => void,
) {
  let origin = {
    x: 0,
    y: 0,
  }

  function updateSpritePosition({ movement }: { movement: Point }) {
    sprite.position.set(origin.x + movement.x, origin.y + movement.y)
    render?.()
  }

  return mountSurface(
    canvas,
    createGesture({
      mapPoint(point) {
        const bounds = canvas.getBoundingClientRect()

        return sprite.parent.toLocal({
          x: ((point.x - bounds.left) * screen.width) / bounds.width,
          y: ((point.y - bounds.top) * screen.height) / bounds.height,
        })
      },
      onPanStart() {
        origin = {
          x: sprite.x,
          y: sprite.y,
        }
      },
      onPan: updateSpritePosition,
      onPanEnd: updateSpritePosition,
      onPanCancel() {
        sprite.position.set(origin.x, origin.y)
        render?.()
      },
    }),
  )
}

export function mountThreeControls(
  canvas: GestureTarget,
  object: { rotation: { x: number; y: number } },
  camera: { zoom: number; updateProjectionMatrix(): void },
  render?: () => void,
) {
  let rotation = {
    x: 0,
    y: 0,
  }
  let zoom = camera.zoom

  function rotateObject({ movement }: { movement: Point }) {
    Object.assign(object.rotation, {
      x: rotation.x + movement.y * 0.01,
      y: rotation.y + movement.x * 0.01,
    })
    render?.()
  }

  function updateCameraZoom({ scale }: { scale: number }) {
    Object.assign(camera, {
      zoom: Math.min(8, Math.max(0.25, zoom * scale)),
    })
    camera.updateProjectionMatrix()
    render?.()
  }

  return mountSurface(
    canvas,
    createGesture({
      onPanStart() {
        rotation = {
          x: object.rotation.x,
          y: object.rotation.y,
        }
      },
      onPan: rotateObject,
      onPanEnd: rotateObject,
      onPanCancel() {
        Object.assign(object.rotation, rotation)
        render?.()
      },
      onPinchStart() {
        zoom = camera.zoom
      },
      onPinch: updateCameraZoom,
      onPinchEnd: updateCameraZoom,
      onPinchCancel() {
        Object.assign(camera, {
          zoom,
        })
        camera.updateProjectionMatrix()
        render?.()
      },
    }),
  )
}
