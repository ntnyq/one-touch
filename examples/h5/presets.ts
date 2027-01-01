import { bindGesture } from 'one-touch/dom'
import type { Rect } from 'one-touch/math'
import {
  createSplitPanePreset,
  createBoardPreset,
  createImageCropPreset,
} from 'one-touch/presets'
import type { BoardMove } from 'one-touch/presets'

function element(selector: string) {
  const node = document.querySelector<HTMLElement>(selector)

  if (!node) {
    throw new Error(selector)
  }

  return node
}

function mountSplit() {
  const split = element('#split')
  const divider = element('#divider')
  const left = element('#split output')
  const right = element('#split output:last-child')
  const manager = createSplitPanePreset({
    size: () => split.clientWidth - divider.offsetWidth,
    min: 0.2,
    max: 0.8,
    snapPoints: [1 / 3, 0.5, 2 / 3],
    render(ratio) {
      const percent = Math.round(100 * ratio)

      split.style.gridTemplateColumns = `${ratio}fr 28px ${1 - ratio}fr`
      left.textContent = `${percent}%`
      right.textContent = `${100 - percent}%`
    },
  })
  const detach = bindGesture(divider, manager, {
    touchAction: 'pan-y',
  })

  return () => {
    detach()
    manager.destroy()
  }
}

function cards(lane: HTMLElement) {
  return Array.from(lane.querySelectorAll<HTMLElement>('.card'))
}

function renderBoard(move: BoardMove<HTMLElement> | null) {
  const ghost = element('#ghost')

  ghost.hidden = !move
  ghost.textContent = move?.item.textContent ?? ''

  for (const node of document.querySelectorAll(
    '#board .source,#board .active,#board .before,#board .append',
  )) {
    node.classList.remove('source', 'active', 'before', 'append')
  }

  if (!move) {
    return
  }

  const { item, rect, to } = move

  item.classList.add('source')
  Object.assign(ghost.style, {
    left: `${rect.x}px`,
    top: `${rect.y}px`,
    width: `${rect.width}px`,
  })

  if (!to) {
    return
  }

  const lane = element(`#${to.column}`)
  const next = cards(lane).filter(card => card !== item)[to.index]

  lane.classList.add('active')

  if (next) {
    next.classList.add('before')
  } else {
    lane.classList.add('append')
  }
}

function mountBoard() {
  const board = element('#board')
  const columns = Array.from(
    board.querySelectorAll<HTMLElement>('.lane'),
    lane => ({
      id: lane.id,
      getRect: () => lane.getBoundingClientRect(),
      getCards() {
        return cards(lane).map(item => ({
          item,
          rect: item.getBoundingClientRect(),
        }))
      },
    }),
  )
  const manager = createBoardPreset({
    columns,
    preview: renderBoard,
    commit(item, _from, to) {
      const lane = element(`#${to.column}`)
      const next = cards(lane).filter(card => card !== item)[to.index]

      lane.insertBefore(item, next ?? null)
    },
  })
  const detach = bindGesture(board, manager, {
    touchAction: 'none',
  })

  window.addEventListener('scroll', manager.refresh)

  return () => {
    window.removeEventListener('scroll', manager.refresh)
    detach()
    manager.destroy()
  }
}

function canvasContext(selector: string) {
  const context = document
    .querySelector<HTMLCanvasElement>(selector)
    ?.getContext('2d')

  if (!context) {
    throw new Error(selector)
  }

  return context
}

function createCropRenderer(source: HTMLCanvasElement) {
  const frame = element('#selection')
  const result = canvasContext('#result')
  const label = element('#dimensions')
  const download = document.querySelector<HTMLAnchorElement>('#save')

  for (const x of [0, 50, 100]) {
    for (const y of [0, 50, 100]) {
      if (x === 50 && y === 50) {
        continue
      }

      const handle = document.createElement('i')

      handle.style.left = `${x}%`
      handle.style.top = `${y}%`
      frame.append(handle)
    }
  }

  return ({ x, y, width, height }: Rect, settled: boolean) => {
    Object.assign(frame.style, {
      left: `${(x / source.width) * 100}%`,
      top: `${(y / source.height) * 100}%`,
      width: `${(width / source.width) * 100}%`,
      height: `${(height / source.height) * 100}%`,
    })
    result.canvas.width = Math.round(width)
    result.canvas.height = Math.round(height)
    result.drawImage(
      source,
      x,
      y,
      width,
      height,
      0,
      0,
      result.canvas.width,
      result.canvas.height,
    )
    label.textContent = `${result.canvas.width} × ${result.canvas.height} px`

    if (settled && download) {
      download.href = result.canvas.toDataURL()
    }
  }
}

async function mountCrop() {
  const context = canvasContext('#source')
  const image = new Image()

  image.src = new URL(
    '../../docs/public/playground/lake.svg',
    import.meta.url,
  ).href
  await image.decode()
  const { canvas } = context
  const { width, height } = canvas

  context.drawImage(image, 0, 0, width, height)
  const render = createCropRenderer(canvas)
  const initial = {
    x: 240,
    y: 90,
    width: 480,
    height: 320,
  }
  const manager = createImageCropPreset(
    {
      bounds: {
        x: 0,
        y: 0,
        width,
        height,
      },
      initial,
      aspectRatio: 1.5,
      handleSize: 36,
      minSize: {
        width: 180,
        height: 120,
      },
      grid: {
        x: 3,
        y: 2,
      },
      render,
    },
    {
      mapPoint({ x, y }) {
        const rect = canvas.getBoundingClientRect()

        return {
          x: ((x - rect.left) * width) / rect.width,
          y: ((y - rect.top) * height) / rect.height,
        }
      },
    },
  )

  render(initial, true)
  const detach = bindGesture(element('#crop'), manager, {
    touchAction: 'none',
  })

  return () => {
    detach()
    manager.destroy()
  }
}

const disposers = [mountSplit(), mountBoard()]
const lifecycle = new AbortController()

window.addEventListener('pagehide', event => {
  if (event.persisted) {
    return
  }

  lifecycle.abort()

  for (const dispose of disposers) {
    dispose()
  }
})

const disposeCrop = await mountCrop()

if (lifecycle.signal.aborted) {
  disposeCrop()
} else {
  disposers.push(disposeCrop)
}
