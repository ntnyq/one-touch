import type { BaseEventOrig, ITouchEvent } from '@tarojs/components'
import { View } from '@tarojs/components'
import { useDidHide } from '@tarojs/taro'
import { useGesture } from 'one-touch/react'
import { useState } from 'react'

function isTouch(event: BaseEventOrig): event is ITouchEvent {
  return 'touches' in event && 'changedTouches' in event
}

export default function Surface() {
  const [taps, setTaps] = useState(0)
  const [holds, setHolds] = useState(0)
  const [result, setResult] = useState('Ready')
  const { handlers, gesture } = useGesture<ITouchEvent>({
    onTap() {
      setTaps(count => count + 1)
      setResult('tap')
    },
    onLongPress() {
      setHolds(count => count + 1)
      setResult('longPress')
    },
    onTransform({ matrix }) {
      setResult(matrix.map(value => value.toFixed(2)).join(' '))
    },
  })

  useDidHide(() => gesture.cancel())

  return (
    <View
      id='surface'
      style={{
        height: '300px',
        padding: '24px',
        background: '#e2f7f3',
        color: '#19334b',
      }}
      onTouchStart={event => isTouch(event) && handlers.onTouchStart(event)}
      onTouchMove={event => isTouch(event) && handlers.onTouchMove(event)}
      onTouchEnd={event => isTouch(event) && handlers.onTouchEnd(event)}
      onTouchCancel={event => isTouch(event) && handlers.onTouchCancel(event)}
    >
      <View>
        Taro React · Tap {taps} · Hold {holds}
      </View>
      <View id='result'>{result}</View>
    </View>
  )
}
