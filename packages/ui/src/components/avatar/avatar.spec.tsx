import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Avatar } from './avatar'

describe('Avatar', () => {
  test('is an image named by the person and shows the initials', () => {
    render(<Avatar id="u1" name="Anna Smith" />)

    const avatar = screen.getByRole('img', { name: 'Anna Smith' })

    expect(avatar).toHaveTextContent('AS')
  })

  test('shows one letter for a one-word name', () => {
    render(<Avatar id="u1" name="Олена" />)

    expect(screen.getByRole('img', { name: 'Олена' })).toHaveTextContent('О')
  })

  test('gives the same id the same tone', () => {
    render(
      <>
        <Avatar id="same" name="Anna Smith" />
        <Avatar id="same" name="Another Name" />
      </>,
    )

    const [first, second] = screen.getAllByRole('img')

    expect(first).toHaveAttribute('data-tone', second?.getAttribute('data-tone'))
  })

  test('spreads different ids over several tones', () => {
    const ids = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']

    render(ids.map((id) => <Avatar key={id} id={id} name={id} />))

    const tones = screen
      .getAllByRole('img')
      .map((avatar) => avatar.getAttribute('data-tone'))

    expect(new Set(tones).size).toBeGreaterThan(1)
  })
})
