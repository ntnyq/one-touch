import { useNativeGesture } from 'one-touch/react-native'
import { createLongPressPan } from 'one-touch/recognizers'
import { useEffect, useState } from 'react'
import { AppState, Text, View } from 'react-native'
import { styles } from './styles.ts'

/**
 * Keep the hold registration stable while displaying each phase.
 */
const HOLD_PLUGINS = [createLongPressPan()] as const

export function TouchSurface() {
  const [result, setResult] = useState('Ready')
  const { gesture, handlers } = useNativeGesture({
    only: ['tap'],
    plugins: HOLD_PLUGINS,
    onTap: () => setResult('Tap'),
    onLongPressPanStart: () => setResult('Holding'),
    onLongPressPanEnd: () => setResult('Released'),
    onLongPressPanCancel: () => setResult('Cancelled'),
  })

  useEffect(() => {
    const subscription = AppState.addEventListener('change', state => {
      if (state !== 'active') {
        gesture.cancel()
      }
    })

    return () => subscription.remove()
  }, [gesture])

  return (
    <View
      {...handlers}
      style={styles.stage}
    >
      <Text style={styles.description}>Tap, hold or scroll vertically</Text>
      <Text style={styles.result}>{result}</Text>
    </View>
  )
}
