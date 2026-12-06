import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { AuditEventIcon } from './audit-event-icon'

describe('AuditEventIcon', () => {
  test('shows a decorative default icon for an unknown type instead of failing', () => {
    const { container } = render(<AuditEventIcon type="something_new" />)

    const circle = container.querySelector('[data-category]')

    expect(circle).toHaveAttribute('data-category', 'people')
    expect(circle?.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})
