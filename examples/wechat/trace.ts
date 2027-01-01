function contact(id: number, x: number, y = 0) {
  return {
    id,
    x,
    y,
  }
}

function frame(
  type: string,
  timeStamp: number,
  points: ReturnType<typeof contact>[],
  changedPoints = points,
) {
  return {
    type,
    timeStamp,
    points,
    changedPoints,
  }
}

const first = contact(1, 0)
const pair = [first, contact(2, 40)]
const second = contact(2, 60, 20)
const trace = [
  frame('start', 0, pair),
  frame('move', 20, [second, first]),
  frame('end', 40, [second], [contact(1, 4)]),
  frame('start', 60, [second, contact(3, 90, 20)], [contact(3, 90, 20)]),
  frame('move', 80, [contact(3, 90, 50), second]),
  frame('end', 100, [], [second, contact(3, 100, 50)]),
]
const drag = [
  frame('start', 0, [contact(1, 0)]),
  frame('move', 40, [contact(1, 40)]),
  frame('end', 60, [], [contact(1, 48)]),
]

type Sample = {
  timeStamp: number
  type: string
  view?: { x: number; y: number; scale: number; rotation: number }
}
type Decision = {
  timeStamp: number
  kind: string
  plugin?: string
  event?: string
  reason?: string
}

function canReplay(value: unknown): value is {
  replay(source: object, options?: object): Sample[] | { decisions: Decision[] }
} {
  return (
    typeof value === 'object'
    && value !== null
    && 'replay' in value
    && typeof value.replay === 'function'
  )
}

function describeFrame({ timeStamp, type, view }: Sample) {
  const label = `${Math.round(timeStamp)} ms · ${type}`

  if (!view) {
    return label
  }

  return `${label} · (${Math.round(view.x)}, ${Math.round(view.y)}) · ${view.scale.toFixed(2)}× · ${Math.round(view.rotation)}°`
}

Page({
  data: {
    title: '',
    rows: [] as string[],
  },
  onReady() {
    this.multi()
  },
  multi() {
    this.run('双指换指 · 复合变换', trace)
  },
  release() {
    this.run('平移 · 松手后的轨迹', drag)
  },
  compete() {
    this.run('优先识别滑动', drag, true)
  },
  run(title: string, frames: typeof drag, competition = false) {
    const component = this.selectComponent(
      competition ? '#competition' : '#surface',
    )

    if (!canReplay(component)) {
      return
    }

    const result = component.replay(
      {
        version: 1,
        frames,
      },
      {
        includeAnimation: true,
        includeDecisions: true,
        frameInterval: 60,
      },
    )
    const rows = Array.isArray(result)
      ? result.map(describeFrame)
      : result.decisions.map(
          item =>
            `${item.timeStamp} ms · ${item.kind} · ${item.plugin ?? ''} ${item.event ?? item.reason ?? ''}`,
        )

    this.setData({
      title,
      rows,
    })
  },
})
