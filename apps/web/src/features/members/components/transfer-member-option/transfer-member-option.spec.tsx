import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { ADMIN_MEMBER } from '../../testing'
import { TransferMemberOption } from './transfer-member-option'

describe('TransferMemberOption', () => {
  test('shows the picture of the member who may become the owner', () => {
    render(
      <ul>
        <TransferMemberOption
          member={{ ...ADMIN_MEMBER, avatarUrl: 'https://s.test/a.webp' }}
          groupName="owner"
          isChecked={false}
          onSelect={() => undefined}
        />
      </ul>,
    )

    const avatar = screen.getByRole('img', { name: ADMIN_MEMBER.name })

    expect(avatar.querySelector('img')).toHaveAttribute(
      'src',
      'https://s.test/a.webp',
    )
  })
})
