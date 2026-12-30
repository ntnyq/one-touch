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
   * The current session is interrupted.
   */
  cancel: 'cancel',
} as const
