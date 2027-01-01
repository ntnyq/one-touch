import { createGesture } from 'one-touch'
import type { MotionEvent, Point } from 'one-touch'
import { bindGesture, bindKeyboard, createAutoScroll } from 'one-touch/dom'
import { createDropzone, createResize } from 'one-touch/interactions'
import type { Rect } from 'one-touch/math'
import { createDragSortPreset } from 'one-touch/presets'

function element(selector: string) {
  const target = document.querySelector<HTMLElement>(selector)

  if (!target) {
    throw new Error(selector)
  }

  return target
}

function createRows() {
  return Array.from(
    {
      length: 20,
    },
    (_, i) => {
      const row = document.createElement('div')

      row.id = `item-${i}`
      row.setAttribute('role', 'option')
      row.className = 'row'
      row.textContent = `Item ${String(i + 1).padStart(2, '0')}`

      return row
    },
  )
}

function createScrollTracker(
  list: HTMLElement,
  scroll: ReturnType<typeof createAutoScroll>,
) {
  return ({ center }: MotionEvent) => {
    const rect = list.getBoundingClientRect()

    scroll.update({
      x: rect.left + center.x,
      y: rect.top + center.y,
    })
  }
}

function selectSortRow(
  list: HTMLElement,
  rows: HTMLElement[],
  index: number,
  reveal = true,
) {
  const row = rows[index]

  if (!row) {
    throw new RangeError('Missing sort row')
  }

  for (const item of rows) {
    item.setAttribute('aria-selected', String(item === row))
  }

  list.setAttribute('aria-activedescendant', row.id)

  if (reveal) {
    row.scrollIntoView({
      block: 'nearest',
    })
  }
}

function createSortControls(
  list: HTMLElement,
  rows: HTMLElement[],
  move: (from: number, to: number) => void,
) {
  const status = element('#sort-status')
  let index = 0
  let origin: number | undefined

  function select(next: number, reveal = true) {
    selectSortRow(list, rows, next, reveal)
    index = next
  }

  function announce(action: string) {
    status.textContent = `${action} ${rows[index]?.textContent ?? ''}, position ${index + 1} of ${rows.length}.`
  }

  function finish() {
    if (origin !== undefined) {
      origin = undefined
      announce('Placed')
    }
  }

  function toggle() {
    if (origin === undefined) {
      origin = index
      announce('Moving')
    } else {
      finish()
    }
  }

  function handleKey(key: string) {
    if (key === 'Escape' && origin !== undefined) {
      move(index, origin)
      select(origin)
      origin = undefined
      announce('Cancelled move of')

      return true
    }

    if (key !== 'ArrowUp' && key !== 'ArrowDown') {
      return false
    }

    const next = index + (key === 'ArrowUp' ? -1 : 1)

    if (rows[next]) {
      if (origin !== undefined) {
        move(index, next)
      }

      select(next)

      if (origin !== undefined) {
        announce('Moving')
      }
    }

    return true
  }

  return {
    select,
    announce,
    finish,
    handleKey,
    toggle,
  }
}

function bindSortKeys(
  list: HTMLElement,
  rows: HTMLElement[],
  move: (from: number, to: number) => void,
) {
  const { select, announce, finish, handleKey, toggle } = createSortControls(
    list,
    rows,
    move,
  )

  select(0, false)
  const detach = bindKeyboard(list, (key, repeat) => {
    if (key !== ' ' && key !== 'Enter') {
      return handleKey(key)
    }

    if (!repeat) {
      toggle()
    }

    return true
  })

  list.addEventListener('blur', finish)
  list.addEventListener('pointerdown', finish)

  return {
    commit(from: number, to: number) {
      move(from, to)
      select(to, false)
      announce('Placed')
    },
    destroy() {
      list.removeEventListener('blur', finish)
      list.removeEventListener('pointerdown', finish)
      detach()
    },
  }
}

function bindRowMovement(list: HTMLElement, rows: HTMLElement[]) {
  return bindSortKeys(list, rows, (from, to) => {
    const [row] = rows.splice(from, 1)

    if (row) {
      rows.splice(to, 0, row)
      list.insertBefore(row, rows[to + 1] ?? null)
    }
  })
}

function mountSort() {
  const list = element('#list')
  const rows = createRows()

  list.replaceChildren(...rows)
  const keys = bindRowMovement(list, rows)
  const scroll = createAutoScroll({
    container: list,
    axis: 'y',
    threshold: 44,
    maxSpeed: 350,
    onScroll: () => sort.refresh(),
  })
  const sort = createDragSortPreset(
    {
      count: rows.length,
      rowHeight: 44,
      hold: {
        delay: 300,
      },
      getScrollTop: () => list.scrollTop,
      preview(move) {
        if (!move) {
          scroll.stop()
        }

        for (const [index, row] of rows.entries()) {
          row.classList.toggle('active', index === move?.from)
          row.classList.toggle('target', index === move?.to)
          row.style.transform =
            index === move?.from ? `translateY(${move.offset}px)` : ''
        }
      },
      commit: (from, to) => keys.commit(from, to),
    },
    {
      mapPoint({ x, y }) {
        const rect = list.getBoundingClientRect()

        return {
          x: x - rect.left,
          y: y - rect.top,
        }
      },
    },
  )

  const track = createScrollTracker(list, scroll)

  sort.subscribe('longPressPanStart', track)
  sort.subscribe('longPressPan', track)
  const detach = bindGesture(list, sort, {
    touchAction: 'none',
  })

  return () => {
    keys.destroy()
    scroll.destroy()
    detach()
    sort.destroy()
  }
}

function createBoxResize(stage: HTMLElement) {
  return createResize({
    edges: {
      bottom: true,
      right: true,
    },
    minSize: {
      width: 100,
      height: 50,
    },
    grid: {
      x: 10,
      y: 10,
    },
    bounds: {
      x: 0,
      y: 0,
      width: stage.clientWidth,
      height: stage.clientHeight,
    },
  })
}

function renderBox(box: HTMLElement, label: HTMLElement, rect: Rect) {
  Object.assign(box.style, {
    left: `${rect.x}px`,
    top: `${rect.y}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
  })
  label.replaceChildren(`${rect.width} × ${rect.height}`)
}

function mountResize() {
  const stage = element('#stage')
  const box = element('#box')
  const label = element('output')
  let start = {
    x: 20,
    y: 20,
    width: 160,
    height: 90,
  }

  const render = (rect: Rect) => renderBox(box, label, rect)
  let resize = createBoxResize(stage)

  function apply(movement: Point) {
    const { rect } = resize(start, movement)

    render(rect)

    return rect
  }

  const gesture = createGesture({
    onPanStart({ movement }) {
      start.width = Math.min(start.width, stage.clientWidth - start.x)
      resize = createBoxResize(stage)
      apply(movement)
    },
    onPan: ({ movement }) => apply(movement),
    onPanEnd({ movement }) {
      start = apply(movement)
    },
    onPanCancel: () => render(start),
  })

  render(start)
  const handle = element('#handle')
  const detachKeys = bindKeyboard(handle, key => {
    const x = Number(key === 'ArrowRight') - Number(key === 'ArrowLeft')
    const y = Number(key === 'ArrowDown') - Number(key === 'ArrowUp')

    if ((!x && !y) || gesture.getState()) {
      return false
    }

    resize = createBoxResize(stage)
    start = apply({
      x: x * 10,
      y: y * 10,
    })

    return true
  })
  const detach = bindGesture(handle, gesture, {
    touchAction: 'none',
  })

  return () => {
    detachKeys()
    detach()
    gesture.destroy()
  }
}

function mountBoard() {
  const card = element('#card')
  const zones = createDropzone<HTMLElement>()

  const lanes = Array.from(document.querySelectorAll<HTMLElement>('.lane'))
  const status = element('#card-status')

  function place(lane: HTMLElement) {
    const focused = document.activeElement === card

    lane.append(card)

    if (focused) {
      card.focus()
    }

    status.textContent = `${card.textContent} in ${lane.getAttribute('aria-label')}`
  }

  function switchLane() {
    const lane = lanes.find(item => item !== card.parentElement)

    if (lane && !gesture.getState()) {
      place(lane)
    }
  }

  for (const lane of lanes) {
    zones.register({
      getRect: () => lane.getBoundingClientRect(),
      accept: item => item.parentElement !== lane,
      onEnter: () => lane.classList.add('active'),
      onLeave: () => lane.classList.remove('active'),
      onDrop() {
        lane.classList.remove('active')
        place(lane)
      },
    })
  }

  function move({ movement, center }: MotionEvent) {
    card.style.transform = `translate(${movement.x}px,${movement.y}px)`
    zones.update(card, center, card.getBoundingClientRect())
  }

  const gesture = createGesture({
    onPanStart: move,
    onPan: move,
    onPanEnd(event) {
      move(event)
      zones.drop()
      card.style.transform = ''
    },
    onPanCancel() {
      zones.cancel()
      card.style.transform = ''
    },
  })
  const detach = bindGesture(card, gesture, {
    preventClick: true,
    touchAction: 'none',
  })

  card.addEventListener('click', switchLane)

  return () => {
    card.removeEventListener('click', switchLane)
    detach()
    gesture.destroy()
    zones.destroy()
  }
}

const cleanup = [mountSort(), mountResize(), mountBoard()]

window.addEventListener(
  'pagehide',
  event => {
    if (!event.persisted) {
      for (const dispose of cleanup) {
        dispose()
      }
    }
  },
  {
    once: true,
  },
)
