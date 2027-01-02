---
outline: 2
pageClass: api-detail
---

# DOM targets & samples {#overview}

## BindGestureOptions {#bind-gesture-options}

Options for a single browser interaction area.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  interface BindGestureOptions {
    touchAction?: string
    pointerTypes?: readonly string[]
    buttons?: number
    ignore?: string | ((event: unknown) => boolean)
    cancelOnLeave?: boolean
    preventClick?: boolean
    preventContextMenu?: boolean
    signal?: {
      readonly aborted: boolean
      addEventListener(type: 'abort', listener: () => void): void
      removeEventListener(type: 'abort', listener: () => void): void
    }
  }
  ```

- **Members**

  - `touchAction` Set `touchAction: 'compute'` to derive scrolling and zoom from enabled recognizers. Use `only: ['pan']` and `pan: { axis: 'x' }` to keep vertical scrolling and viewport pinch zoom. Omit `touchAction` to preserve existing CSS. Explicit CSS values take precedence.
  - `pointerTypes` Allowed pointer types at contact start. Touch Events use "touch". Omit to accept every device.
  - `buttons` Allowed mouse buttons as a bit mask from 0 to 31. Zero excludes mice.
  - `ignore` Skip matching descendants on the visible event path, including open shadow roots, or skip presses when the predicate returns true. Subsequent changes to ignored contacts do not affect other contacts.
  - `cancelOnLeave` Cancel the session when a tracked point moves or lifts outside the target bounds.
  - `preventClick` Suppress the next pointer click after panEnd. Requires a manager with pan.
  - `preventContextMenu` Prevent the browser context menu on this surface.
  - `signal` Detach when an AbortSignal aborts, including before installation.

- **Example**

  ```ts
  import type { BindGestureOptions } from 'one-touch/dom'

  const options: BindGestureOptions = { touchAction: 'pan-y' }
  ```

- **See also**

  [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/types.ts)

## GestureTarget {#gesture-target}

Browser operations used by the binding, independent of global DOM declarations.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  interface GestureTarget {
    readonly style: {
      touchAction: string
    }
    addEventListener(
      type: string,
      listener: (event: unknown) => void,
      options?: {
        passive?: boolean
        capture?: boolean
      },
    ): void
    readonly ownerDocument?: {
      readonly defaultView: Pick<
        GestureTarget,
        'addEventListener' | 'removeEventListener'
      > | null
    }
    removeEventListener(
      type: string,
      listener: (event: unknown) => void,
      options?: {
        capture?: boolean
      },
    ): void
    setPointerCapture?(id: number): void
    releasePointerCapture?(id: number): void
  }
  ```

- **Members**

  - `style` Inline styles restored on cleanup.
  - `addEventListener` Register a listener on this interaction area.
  - `ownerDocument` Owner document and window for pointer updates and cancellation on blur, pagehide or document hiding.
  - `removeEventListener` Remove the same listener on cleanup.
  - `setPointerCapture` Keep receiving events outside the element when supported.
  - `releasePointerCapture` Drop capture when the session ends or the binding is removed.

- **Example**

  ```ts
  import type { GestureTarget } from 'one-touch/dom'

  type AttachListener = GestureTarget['addEventListener']
  ```

- **See also**

  [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/types.ts)

## WheelOptions {#wheel-options}

Browser listener policy for wheel and trackpad input.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  interface WheelOptions {
    passive?: boolean
  }
  ```

- **Members**

  - `passive` Set false to allow preventDefault on cancelable samples.

- **Example**

  ```ts
  import type { WheelOptions } from 'one-touch/dom'

  const options: WheelOptions = { passive: false }
  ```

- **See also**

  [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## TrackpadSample {#trackpad-sample}

Incremental viewport motion from a wheel event.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  interface TrackpadSample extends ClientPosition {
    readonly deltaX: number
    readonly deltaY: number
    readonly scale: number
  }
  ```

- **Members**

  - `deltaX` Horizontal wheel delta in CSS pixels, zero during zoom.
  - `deltaY` Vertical wheel delta in CSS pixels, zero during zoom.
  - `scale` Multiplicative zoom about the client position, one during scrolling.

- **Example**

  ```ts
  import type { TrackpadSample } from 'one-touch/dom'

  const scale = (sample: TrackpadSample) => sample.scale
  ```

- **See also**

  [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## WheelSample {#wheel-sample}

Wheel motion in the platform's original units.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  interface WheelSample extends ClientPosition {
    readonly deltaMode: number
    readonly deltaX: number
    readonly deltaY: number
    readonly ctrlKey: boolean
    readonly cancelable?: boolean
    preventDefault?(): void
  }
  ```

- **Members**

  - `deltaMode` Zero for pixels, one for lines, two for pages.
  - `deltaX` Horizontal scroll delta.
  - `deltaY` Vertical scroll delta.
  - `ctrlKey` Whether Control is pressed.
  - `cancelable` Whether the host permits cancellation of this sample.
  - `preventDefault` Request cancellation on a cancelable native wheel event.

- **Example**

  ```ts
  import type { WheelSample } from 'one-touch/dom'

  const delta = (sample: WheelSample) => [
    sample.deltaX,
    sample.deltaY,
    sample.deltaMode,
  ]
  ```

- **See also**

  [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## HoverSample {#hover-sample}

Native pointer or fallback mouse boundary event.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  interface HoverSample extends ClientPosition {
    readonly type: string
    readonly pointerType?: string
  }
  ```

- **Members**

  - `type` Platform event name.
  - `pointerType` Device category when Pointer Events are available.

- **Example**

  ```ts
  import type { HoverSample } from 'one-touch/dom'

  const device = (sample: HoverSample) => sample.pointerType
  ```

- **See also**

  [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/desktop.ts)

## AutoScrollOptions {#auto-scroll-options}

Browser edge scrolling in CSS pixels.

- **Import** `one-touch/dom`, `@one-touch/dom`

- **Type**

  ```ts
  interface AutoScrollOptions extends EdgeScrollOptions {
    container: Scroller
    parents?: readonly Scroller[]
    axis?: keyof Point
    onScroll?: (delta: Point) => void
  }
  ```

- **Members**

  - `container` Innermost viewport.
  - `parents` Additional scroll surfaces in order from nearest to farthest.
  - `axis` Restrict to one axis. Omit for both.
  - `onScroll` Actual combined displacement after rounding and boundary clamping.

- **Example**

  ```ts
  import type { AutoScrollOptions } from 'one-touch/dom'

  const options: AutoScrollOptions = {
    container: document.documentElement,
    axis: 'y',
  }
  ```

- **See also**

  [EdgeScrollOptions](./edge-scroll.md#edge-scroll-options) · [Point](./math-geometry.md#point) · [Package guide](../packages/dom.md) · [Source](https://github.com/ntnyq/one-touch/blob/main/packages/platforms/dom/src/autoScroll.ts)
