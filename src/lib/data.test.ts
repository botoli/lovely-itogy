import { describe, expect, it } from 'vitest'
import { Day, Memory, prettyDate } from './data'

describe('data contracts', () => {
  it('rejects malformed calendar entries', () => expect(Day.safeParse({ date: '2026-01-01', total: 'x', people: {} }).success).toBe(false))
  it('requires explicit approval for memories', () => expect(Memory.safeParse({ id: '1', date: '2026-01-01', text: 'a', author: 'a', sourceIds: [1], approved: false }).success).toBe(false))
  it('formats the calendar day without timezone drift', () => expect(prettyDate('2026-01-01')).toContain('1 января'))
})
