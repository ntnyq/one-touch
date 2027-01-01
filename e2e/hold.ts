import { mountGestureFixture } from './mountGestureFixture.ts'

mountGestureFixture('hold', 180, surface => ({
  longPress: {
    delay: 250,
  },
  onLongPress: () => surface.setAttribute('data-held', 'yes'),
}))
