import { describe, expect, it } from 'vitest'
import {
  canTransitionEventStatus,
  EVENT_STATUSES,
} from '../../shared/types/domain'

describe('event status transitions', () => {
  it('rejects invalid statuses', () => {
    expect(EVENT_STATUSES).toContain('draft')
    expect(EVENT_STATUSES).toContain('drawn')
    expect(EVENT_STATUSES).toContain('cancelled')
  })

  it('allows forward transitions', () => {
    expect(canTransitionEventStatus('draft', 'ready')).toBe(true)
    expect(canTransitionEventStatus('ready', 'drawn')).toBe(true)
    expect(canTransitionEventStatus('drawn', 'active')).toBe(true)
    expect(canTransitionEventStatus('active', 'finished')).toBe(true)
    expect(canTransitionEventStatus('cancelled', 'draft')).toBe(true)
  })

  it('allows reversal within open states', () => {
    expect(canTransitionEventStatus('ready', 'draft')).toBe(true)
    expect(canTransitionEventStatus('drawn', 'ready')).toBe(true)
  })

  it('does not allow leaving finished events', () => {
    for (const to of EVENT_STATUSES) {
      expect(canTransitionEventStatus('finished', to)).toBe(false)
    }
  })

  it('rejects self-transitions', () => {
    for (const from of EVENT_STATUSES) {
      expect(canTransitionEventStatus(from, from)).toBe(false)
    }
  })

  it('has no transitions from finished', () => {
    expect(canTransitionEventStatus('finished', 'cancelled')).toBe(false)
  })
})
