/**
 * Use the same mount and teardown code for source and installed bundles.
 * The target is supplied by the caller so importing the module is SSR-safe.
 */
export const DOM_CONSUMER_SOURCE = `
  import {createGesture} from 'one-touch'
  import {bindGesture} from 'one-touch/dom'
  export function mount(target: Parameters<typeof bindGesture>[0]) {
    const gesture = createGesture()
    const unbind = bindGesture(target, gesture)
    return () => { try { unbind() } finally { gesture.destroy() } }
  }
`
