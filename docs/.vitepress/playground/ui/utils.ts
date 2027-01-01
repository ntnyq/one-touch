import { clsx } from 'clsx'
import type { ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

/**
 * Merge conditional Tailwind utilities, giving caller overrides precedence.
 * @param inputs - Class names and conditional class maps.
 * @returns The resolved utility classes.
 */
export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}
