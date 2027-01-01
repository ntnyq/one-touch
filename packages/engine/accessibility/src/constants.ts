/**
 * Host key values for unmodified keyboard commands.
 */
export const KEY = {
  /**
   * Toggle the active operation.
   */
  space: ' ',
  /**
   * Confirm or begin editing.
   */
  enter: 'Enter',
  /**
   * Roll back a pending operation.
   */
  escape: 'Escape',
  /**
   * First enabled item.
   */
  home: 'Home',
  /**
   * Last enabled item.
   */
  end: 'End',
  /**
   * Previous column.
   */
  left: 'ArrowLeft',
  /**
   * Next column.
   */
  right: 'ArrowRight',
  /**
   * Previous row.
   */
  up: 'ArrowUp',
  /**
   * Next row.
   */
  down: 'ArrowDown',
} as const

/**
 * Transitions reported to the host.
 */
export const PHASE = {
  /**
   * Capture the original value.
   */
  start: 'start',
  /**
   * Display a tentative change.
   */
  preview: 'preview',
  /**
   * Persist the last preview.
   */
  commit: 'commit',
  /**
   * Restore the starting value.
   */
  cancel: 'cancel',
} as const
