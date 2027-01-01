export interface Contact {
  id: number
  x: number
  y: number
}

export interface Surface {
  feed(
    phase: string,
    timestamp: number,
    touches: Contact[],
    changed: Contact[],
  ): void
  cancel(): void
  destroy(): void
}

export declare function createSurface(
  report: (phase: string, x: number, y: number) => void,
): Surface
