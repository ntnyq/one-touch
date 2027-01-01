import { createSession } from '@one-touch/core'
import { assert, expect, it } from 'vitest'
import { createContact } from '../../src/shared/contact.ts'
import { createSingleContact } from '../singleContact.ts'

it('shares motion within a frame and starts fresh after release', () => {
  const session = createSession()
  const contact = createContact()

  for (const [type, time, x, delta] of [
    ['start', 0, 0, 0],
    ['move', 10, 20, 20],
    ['end', 20, 25, 5],
    ['start', 30, 50, 0],
  ] as const) {
    const frame = session.feed(createSingleContact(type, time, x))

    assert(frame)
    const sample = contact.read(frame)

    assert(sample)
    expect(contact.readPress(frame)).toBe(sample)
    expect(sample.event.delta.x).toBe(delta)
  }

  session.destroy()
})
