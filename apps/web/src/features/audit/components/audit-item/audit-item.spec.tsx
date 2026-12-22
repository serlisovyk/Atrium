import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { AuditEvent } from '@atrium/shared'
import { buildAuditEvent } from '../../testing'
import { AuditItem } from './audit-item'

function renderItem(type: AuditEvent['type']) {
  const event = buildAuditEvent(1, { type })

  return render(
    <ul>
      <AuditItem event={event} />
    </ul>,
  )
}

describe('AuditItem', () => {
  test('shows the picture of the person who did it', () => {
    const { actor } = buildAuditEvent(1)

    if (!actor) throw new Error('No actor in the fixture')

    const event = buildAuditEvent(1, {
      actor: { ...actor, avatarUrl: 'https://s.test/a.webp' },
    })

    render(
      <ul>
        <AuditItem event={event} />
      </ul>,
    )

    const avatar = screen.getByRole('img', { name: actor.name })

    expect(avatar.querySelector('img')).toHaveAttribute(
      'src',
      'https://s.test/a.webp',
    )
  })

  test('shows a danger icon for a ban', () => {
    const { container } = renderItem('account_banned')

    const circle = container.querySelector('[data-category]')

    expect(circle).toHaveAttribute('data-category', 'danger')
    expect(circle?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })

  test('shows a neutral icon for a role change', () => {
    const { container } = renderItem('member_role_changed')

    expect(container.querySelector('[data-category]')).toHaveAttribute(
      'data-category',
      'people',
    )
  })

  test('shows a settings icon for a password change', () => {
    const { container } = renderItem('password_changed')

    expect(container.querySelector('[data-category]')).toHaveAttribute(
      'data-category',
      'settings',
    )
  })
})
