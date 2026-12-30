import { useGesture } from 'one-touch/react'
import { useRef, useState } from 'react'

export function DragSurface() {
  const committed = useRef(0)
  const [x, setX] = useState(0)
  const { ref } = useGesture({
    touchAction: 'pan-y',
    pan: {
      axis: 'x',
    },
    onPan: ({ movement }) => setX(committed.current + movement.x),
    onPanEnd({ movement }) {
      committed.current += movement.x
      setX(committed.current)
    },
    onPanCancel: () => setX(committed.current),
  })

  return <div ref={ref}>Horizontal offset: {x}px</div>
}
