import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

/**
 * Narrow parsed data to a non-array object before checking its fields.
 * @param value - Parsed JSON value.
 * @param message - Optional context for assertion failures.
 */
export function assertRecord(
  value: unknown,
  message?: string,
): asserts value is Record<string, unknown> {
  assert.ok(
    typeof value === 'object' && value !== null && !Array.isArray(value),
    message,
  )
}

/**
 * Read a JSON object without assuming the types of its fields.
 * @param path - File to parse.
 * @param message - Optional context for an invalid root value.
 * @returns Parsed object for schema-specific validation.
 */
export function readJsonRecord(path: string, message?: string) {
  const data: unknown = JSON.parse(readFileSync(path, 'utf8'))

  assertRecord(data, message)

  return data
}
