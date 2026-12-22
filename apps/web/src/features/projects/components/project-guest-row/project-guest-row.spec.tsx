import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ProjectGuestRow } from './project-guest-row'

describe('ProjectGuestRow', () => {
  test('shows the picture of the guest', () => {
    render(
      <ul>
        <ProjectGuestRow
          userId="u1"
          name="Margaret"
          email="margaret@example.com"
          avatarUrl="https://s.test/a.webp"
        />
      </ul>,
    )

    const avatar = screen.getByRole('img', { name: 'Margaret' })

    expect(avatar.querySelector('img')).toHaveAttribute(
      'src',
      'https://s.test/a.webp',
    )
  })
})
