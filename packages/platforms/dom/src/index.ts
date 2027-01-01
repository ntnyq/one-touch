export { bindGesture } from './core.ts'
export type { BindGestureOptions, GestureTarget } from './types.ts'
export { bindWheel, bindTrackpad, bindHover } from './desktop.ts'
export type {
  WheelOptions,
  TrackpadSample,
  WheelSample,
  HoverSample,
} from './desktop.ts'
export { consumeScroll } from './scroll.ts'
export { createAutoScroll } from './autoScroll.ts'
export type { AutoScrollOptions } from './autoScroll.ts'
export { bindKeyboard } from './keyboard.ts'
