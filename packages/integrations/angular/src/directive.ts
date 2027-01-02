import { Directive, EventEmitter, signal } from '@angular/core'
import type { GestureBinding, UseGestureOptions } from '@one-touch/bindings'
import { injectGesture } from './core.ts'

/**
 * Use the same payload for a template output and its corresponding callback.
 */
type Payload<K extends keyof UseGestureOptions> =
  NonNullable<UseGestureOptions[K]> extends (event: infer T) => void ? T : never

/**
 * Notify the configured callback before passing the same payload to Angular.
 * @param output - Template event for this recognizer.
 * @param callback - Optional listener supplied in the preset.
 * @returns A listener shared by both delivery paths.
 */
function forwardGesture<T>(
  output: EventEmitter<T>,
  callback: ((event: T) => void) | undefined,
) {
  return (event: T) => {
    callback?.(event)
    output.emit(event)
  }
}

/**
 * Bind the preset to a template element and expose its controls as #surface="oneTouch".
 * @example
 * ```typescript
 * import { OneTouchDirective } from 'one-touch/angular'
 * // Use this metadata on a standalone component with a count field.
 * const metadata = {
 *   imports: [OneTouchDirective],
 *   template: '<button oneTouch (oneTouchTap)="count = count + 1">{{ count }}</button>',
 * }
 * ```
 */
@Directive({
  selector: '[oneTouch]',
  standalone: true,
  exportAs: 'oneTouch',
  inputs: ['oneTouch'],
  outputs: [
    'oneTouchTap',
    'oneTouchDoubleTap',
    'oneTouchLongPress',
    'oneTouchPan',
    'oneTouchSwipe',
    'oneTouchPinch',
    'oneTouchRotate',
  ],
})
export class OneTouchDirective {
  /**
   * Track input changes after Angular assigns the initial template value.
   */
  private readonly options = signal<UseGestureOptions>({})

  /**
   * Accept a static attribute or a bound preset configuration.
   * @param value - Empty and nullish inputs select the default preset.
   */
  set oneTouch(value: UseGestureOptions | '' | null | undefined) {
    this.options.set(value === '' ? {} : (value ?? {}))
  }

  /**
   * Emit the same event as onTap.
   */
  readonly oneTouchTap: EventEmitter<Payload<'onTap'>> = new EventEmitter<
    Payload<'onTap'>
  >()

  /**
   * Emit the same event as onDoubleTap.
   */
  readonly oneTouchDoubleTap: EventEmitter<Payload<'onDoubleTap'>> =
    new EventEmitter<Payload<'onDoubleTap'>>()

  /**
   * Emit the same event as onLongPress.
   */
  readonly oneTouchLongPress: EventEmitter<Payload<'onLongPress'>> =
    new EventEmitter<Payload<'onLongPress'>>()

  /**
   * Emit the same event as onPan.
   */
  readonly oneTouchPan: EventEmitter<Payload<'onPan'>> = new EventEmitter<
    Payload<'onPan'>
  >()

  /**
   * Emit the same event as onSwipe.
   */
  readonly oneTouchSwipe: EventEmitter<Payload<'onSwipe'>> = new EventEmitter<
    Payload<'onSwipe'>
  >()

  /**
   * Emit the same event as onPinch.
   */
  readonly oneTouchPinch: EventEmitter<Payload<'onPinch'>> = new EventEmitter<
    Payload<'onPinch'>
  >()

  /**
   * Emit the same event as onRotate.
   */
  readonly oneTouchRotate: EventEmitter<Payload<'onRotate'>> = new EventEmitter<
    Payload<'onRotate'>
  >()

  /**
   * Stable host controls shared by template listeners and configured callbacks.
   */
  readonly binding: GestureBinding = injectGesture(() => {
    const options = this.options()

    return {
      ...options,
      onTap: forwardGesture(this.oneTouchTap, options.onTap),
      onDoubleTap: forwardGesture(this.oneTouchDoubleTap, options.onDoubleTap),
      onLongPress: forwardGesture(this.oneTouchLongPress, options.onLongPress),
      onPan: forwardGesture(this.oneTouchPan, options.onPan),
      onSwipe: forwardGesture(this.oneTouchSwipe, options.onSwipe),
      onPinch: forwardGesture(this.oneTouchPinch, options.onPinch),
      onRotate: forwardGesture(this.oneTouchRotate, options.onRotate),
    }
  })
}
