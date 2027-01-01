import { createGesture } from 'one-touch'
import { bindGesture } from 'one-touch/dom'
import { createCanvasMapper } from 'one-touch/math'
import type { Matrix } from 'one-touch/math'
import { bindSurfaceMapping } from './bindSurfaceMapping.ts'

function createShaderProgram(gl: WebGLRenderingContext) {
  const program = gl.createProgram()

  function compileAndAttachShader(type: number, source: string) {
    const shader = gl.createShader(type)

    if (!shader) {
      throw new Error('WebGL shader unavailable')
    }

    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    gl.attachShader(program, shader)
    gl.deleteShader(shader)
  }

  compileAndAttachShader(
    gl.VERTEX_SHADER,
    `
 attribute vec2 position;
 attribute vec3 color;
 varying vec3 tint;
 uniform mat3 model;
 void main(){
   vec2 p = (model * vec3(position,1.)).xy;
   gl_Position = vec4(p.x,-p.y,0.,1.);
   tint = color;
 }`,
  )
  compileAndAttachShader(
    gl.FRAGMENT_SHADER,
    `
 precision mediump float;
 varying vec3 tint;
 void main(){ gl_FragColor = vec4(tint,1.); }`,
  )
  gl.linkProgram(program)

  if (gl.getProgramParameter(program, gl.LINK_STATUS) !== true) {
    throw new Error(gl.getProgramInfoLog(program) ?? 'Link failed')
  }

  return program
}

function createTriangleRenderer(gl: WebGLRenderingContext) {
  const program = createShaderProgram(gl)

  gl.useProgram(program)
  const buffer = gl.createBuffer()

  gl.bindBuffer(gl.ARRAY_BUFFER, buffer)
  gl.bufferData(
    gl.ARRAY_BUFFER,
    new Float32Array([
      0, -0.65, 1, 0.82, 0.3, -0.62, 0.45, 0.08, 0.88, 0.72, 0.62, 0.45, 0.62,
      0.45, 1,
    ]),
    gl.STATIC_DRAW,
  )
  const position = gl.getAttribLocation(program, 'position')
  const color = gl.getAttribLocation(program, 'color')

  gl.enableVertexAttribArray(position)
  gl.enableVertexAttribArray(color)
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 20, 0)
  gl.vertexAttribPointer(color, 3, gl.FLOAT, false, 20, 8)
  const model = gl.getUniformLocation(program, 'model')

  return {
    draw(objects: readonly Matrix[]) {
      gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight)
      gl.clearColor(0.06, 0.14, 0.22, 1)
      gl.clear(gl.COLOR_BUFFER_BIT)

      for (const [a, b, c, d, x, y] of objects) {
        gl.uniformMatrix3fv(model, false, [a, b, 0, c, d, 0, x, y, 1])
        gl.drawArrays(gl.TRIANGLES, 0, 3)
      }
    },
    destroy() {
      gl.deleteBuffer(buffer)
      gl.deleteProgram(program)
    },
  }
}

function multiplyMatrices(
  [a, b, c, d, e, f]: Matrix,
  [g, h, i, j, k, l]: Matrix,
): Matrix {
  return [
    a * g + c * h,
    b * g + d * h,
    a * i + c * j,
    b * i + d * j,
    a * k + c * l + e,
    b * k + d * l + f,
  ]
}

function mountWebglDemo(elements: {
  canvas: HTMLCanvasElement
  output: HTMLOutputElement
  button: HTMLButtonElement
}) {
  const { canvas, output, button } = elements
  const gl = canvas.getContext('webgl', {
    preserveDrawingBuffer: true,
  })

  if (!gl) {
    output.textContent = 'WebGL unavailable'
    button.disabled = true

    return
  }

  const scene = createTriangleScene(gl, output)
  let map = createCanvasMapper()
  const gesture = createGesture({
    mapPoint: p => map(p),
    onTransformStart: e => scene.start(e.center),
    onTransform: e => scene.move(e.matrix),
    onTransformEnd(e) {
      scene.move(e.matrix)
      refreshCanvasMapping()
    },
    onTransformCancel() {
      scene.cancel()
      refreshCanvasMapping()
    },
  })

  function refreshCanvasMapping() {
    if (!gesture.getState() && canvas.clientWidth) {
      map = resizeCanvasAndCreateMapper(canvas)
      scene.draw()
    }
  }

  const dispose = bindContextEvents(
    elements,
    gesture,
    scene,
    refreshCanvasMapping,
  )

  bindSceneControls(
    elements,
    gesture,
    {
      destroy() {
        dispose()
        scene.destroy()
      },
    },
    {
      refreshCanvasMapping,
      restore: () => scene.reset(),
    },
  )
}

function createTriangleScene(
  gl: WebGLRenderingContext,
  output: HTMLOutputElement,
) {
  const label = output
  const identity: Matrix = [1, 0, 0, 1, 0, 0]
  const small: Matrix = [0.35, 0, 0, 0.35, 0.65, 0.65]
  const objects = [identity, small]
  let active = 0
  let base = identity
  let gpu: ReturnType<typeof createTriangleRenderer> | undefined =
    createTriangleRenderer(gl)

  function draw() {
    if (!gpu) {
      return
    }

    gpu.draw(objects)
    label.textContent = objects
      .map((m, i) => `#${i + 1} ${m.map(n => n.toFixed(2)).join(' · ')}`)
      .join(' / ')
  }

  return {
    draw,
    start(point: { x: number; y: number }) {
      const index = objects.findLastIndex(matrix =>
        isPointInTriangle(matrix, point),
      )

      if (index >= 0) {
        active = index
      }

      base = objects[active] ?? identity
    },
    move(matrix: Matrix) {
      objects[active] = multiplyMatrices(matrix, base)
      draw()
    },
    cancel() {
      objects[active] = base
      draw()
    },
    reset() {
      objects[0] = identity
      objects[1] = small
      active = 0
      draw()
    },
    lost() {
      gpu = undefined
      label.textContent = 'WebGL context lost'
    },
    restore() {
      gpu = createTriangleRenderer(gl)
      draw()
    },
    destroy() {
      gpu?.destroy()
    },
  }
}

function isPointInTriangle(matrix: Matrix, point: { x: number; y: number }) {
  const [a, b, c, d] = matrix

  if (!(a * d - b * c)) {
    return false
  }

  const { x, y } = createCanvasMapper({
    matrix,
  })(point)

  return y >= -0.65 && y <= 0.45 && Math.abs(x) <= (0.62 * (y + 0.65)) / 1.1
}

function bindContextEvents(
  { canvas, button }: { canvas: HTMLCanvasElement; button: HTMLButtonElement },
  gesture: ReturnType<typeof createGesture>,
  scene: ReturnType<typeof createTriangleScene>,
  refreshCanvasMapping: () => void,
) {
  const control = button

  function handleContextLost(event: Event) {
    event.preventDefault()
    gesture.disable()
    control.disabled = true
    scene.lost()
  }

  function handleContextRestored() {
    scene.restore()
    gesture.enable()
    control.disabled = false
    refreshCanvasMapping()
  }

  canvas.addEventListener('webglcontextlost', handleContextLost)
  canvas.addEventListener('webglcontextrestored', handleContextRestored)

  return () => {
    canvas.removeEventListener('webglcontextlost', handleContextLost)
    canvas.removeEventListener('webglcontextrestored', handleContextRestored)
  }
}

function bindSceneControls(
  elements: { canvas: HTMLCanvasElement; button: HTMLButtonElement },
  gesture: ReturnType<typeof createGesture>,
  scene: { destroy: () => void },
  {
    refreshCanvasMapping,
    restore,
  }: { refreshCanvasMapping: () => void; restore: () => void },
) {
  const { canvas, button } = elements

  refreshCanvasMapping()
  const unbindMapping = bindSurfaceMapping(canvas, refreshCanvasMapping)
  const unbind = bindGesture(canvas, gesture, {
    touchAction: 'none',
  })
  const observer = new ResizeObserver(refreshCanvasMapping)

  observer.observe(canvas)

  function resetScene() {
    gesture.cancel()
    restore()
  }

  button.addEventListener('click', resetScene)
  window.addEventListener('pagehide', event => {
    gesture.cancel()

    if (event.persisted) {
      return
    }

    observer.disconnect()
    unbindMapping()
    button.removeEventListener('click', resetScene)
    unbind()
    gesture.destroy()
    scene.destroy()
  })
}

const canvas = document.querySelector('canvas')
const output = document.querySelector('output')
const button = document.querySelector('button')

if (canvas && output && button) {
  mountWebglDemo({
    canvas,
    output,
    button,
  })
}

function resizeCanvasAndCreateMapper(element: HTMLCanvasElement) {
  const surface = element
  const { left, top, width } = surface.getBoundingClientRect()

  const size = Math.round(width * window.devicePixelRatio)

  surface.width = size
  surface.height = size
  const half = size / 2

  return createCanvasMapper({
    left,
    top,
    pixelRatio: size / width,
    matrix: [half, 0, 0, half, half, half],
  })
}
