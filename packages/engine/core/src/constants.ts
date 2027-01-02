/**
 * Input phases shared by platform adapters and gesture recognizers.
 */
export const INPUT_TYPE = {
  /**
   * One or more contacts begin.
   */
  start: 'start',
  /**
   * Active contacts change position.
   */
  move: 'move',
  /**
   * One or more contacts lift.
   */
  end: 'end',
  /**
   * One or more contacts are interrupted. The default policy ends the session.
   */
  cancel: 'cancel',
} as const

/**
 * Scope of a cancellation sample supplied to feed().
 */
export const POINTER_CANCEL = {
  /**
   * Interrupt all contacts, including those still reported by the host.
   */
  session: 'session',
  /**
   * Retire only the changed contacts in a complete snapshot.
   */
  contact: 'contact',
} as const
