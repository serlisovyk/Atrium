import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { OWNER_MEMBER } from '../../testing'
import { MemberItem } from './member-item'

describe('MemberItem', () => {
  test('shows the picture of the member', () => {
    render(
      <ul>
        <MemberItem
          member={{ ...OWNER_MEMBER, avatarUrl: 'https://s.test/a.webp' }}
        />
      </ul>,
    )

    const avatar = screen.getByRole('img', { name: OWNER_MEMBER.name })

    expect(avatar.querySelector('img')).toHaveAttribute(
      'src',
      'https://s.test/a.webp',
    )
  })
})
