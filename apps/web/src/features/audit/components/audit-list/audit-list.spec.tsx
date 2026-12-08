import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { AuditEvent } from '@atrium/shared'
import { buildAuditEvent } from '../../testing'
import { AuditList } from './audit-list'

const FIRST_LOAD = [buildAuditEvent(1), buildAuditEvent(2)]

function renderList(events: readonly AuditEvent[], hasMotion = true) {
  const { rerender } = render(<AuditList events={events} hasMotion={hasMotion} />)

  return {
    rerender: (nextEvents: readonly AuditEvent[]) =>
      rerender(<AuditList events={nextEvents} hasMotion={hasMotion} />),
  }
}

function getMotions() {
  return screen.getAllByRole('listitem').map((row) => row.dataset.rowMotion)
}

describe('AuditList', () => {
  test('lets the events of the first load enter', () => {
    renderList(FIRST_LOAD)

    expect(getMotions()).toEqual(['enter', 'enter'])
  })

  test('marks an event that arrives later as new and not the others', () => {
    const { rerender } = renderList(FIRST_LOAD)

    rerender([buildAuditEvent(3), ...FIRST_LOAD])

    expect(getMotions()).toEqual(['new', 'enter', 'enter'])
  })

  test('marks nothing when it has no motion', () => {
    const { rerender } = renderList(FIRST_LOAD, false)

    rerender([buildAuditEvent(3), ...FIRST_LOAD])

    expect(getMotions()).toEqual([undefined, undefined, undefined])
  })
})
