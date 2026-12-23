import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { PersonAvatar } from './person-avatar'

describe('PersonAvatar', () => {
  test('shows the initials and the picture of a person', () => {
    render(
      <PersonAvatar
        person={{ id: 'u1', name: 'Ada Lovelace', avatarUrl: 'https://s.test/a' }}
      />,
    )

    const avatar = screen.getByRole('img', { name: 'Ada Lovelace' })

    expect(avatar).toHaveTextContent('AL')
    expect(avatar.querySelector('img')).toHaveAttribute('src', 'https://s.test/a')
  })

  test('is grey and without initials for a person who is gone', () => {
    render(<PersonAvatar person={null} />)

    const avatar = screen.getByRole('img', { name: 'Видалений користувач' })

    expect(avatar).toHaveAttribute('data-anonymous')
    expect(avatar.textContent).toBe('')
  })
})
