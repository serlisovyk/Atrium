import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Avatar } from './avatar'

describe('Avatar', () => {
  test('is an image named by the person and shows the initials', () => {
    render(<Avatar id="u1" name="Anna Smith" />)

    const avatar = screen.getByRole('img', { name: 'Anna Smith' })

    expect(avatar).toHaveTextContent('AS')
  })

  test('shows an icon and no initials for a person who is gone', () => {
    render(<Avatar id="u1" name="Deleted user" isAnonymous />)

    const avatar = screen.getByRole('img', { name: 'Deleted user' })

    expect(avatar.textContent).toBe('')
    expect(avatar).toHaveAttribute('data-anonymous')
    expect(avatar).not.toHaveAttribute('data-tone')
    expect(avatar.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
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

  describe('image', () => {
    function getImage(avatar: HTMLElement) {
      return avatar.querySelector('img')
    }

    test('shows no image without src', () => {
      render(<Avatar id="u1" name="Anna Smith" />)

      expect(getImage(screen.getByRole('img'))).toBeNull()
    })

    test('shows no image for a person without one', () => {
      render(<Avatar id="u1" name="Anna Smith" src={null} />)

      const avatar = screen.getByRole('img', { name: 'Anna Smith' })

      expect(getImage(avatar)).toBeNull()
      expect(avatar).not.toHaveAttribute('data-image')
    })

    test('keeps the initials and the name while the image loads', () => {
      render(<Avatar id="u1" name="Anna Smith" src="/a.png" />)

      const avatar = screen.getByRole('img', { name: 'Anna Smith' })

      expect(getImage(avatar)).toHaveAttribute('src', '/a.png')
      expect(avatar).toHaveAttribute('data-image', 'loading')
      expect(avatar).toHaveTextContent('AS')
    })

    test('marks the avatar as loaded when the image loads', () => {
      render(<Avatar id="u1" name="Anna Smith" src="/a.png" />)

      const avatar = screen.getByRole('img', { name: 'Anna Smith' })
      const image = getImage(avatar)
      if (image) fireEvent.load(image)

      expect(avatar).toHaveAttribute('data-image', 'loaded')
      expect(getImage(avatar)).not.toBeNull()
    })

    test('drops the image and shows the initials when it fails', () => {
      render(<Avatar id="u1" name="Anna Smith" src="/broken.png" />)

      const avatar = screen.getByRole('img', { name: 'Anna Smith' })
      const image = getImage(avatar)
      if (image) fireEvent.error(image)

      expect(getImage(avatar)).toBeNull()
      expect(avatar).toHaveAttribute('data-image', 'failed')
      expect(avatar).toHaveTextContent('AS')
    })

    test('starts loading again when src changes after a failure', () => {
      const { rerender } = render(
        <Avatar id="u1" name="Anna Smith" src="/broken.png" />,
      )

      const avatar = screen.getByRole('img', { name: 'Anna Smith' })
      const image = getImage(avatar)
      if (image) fireEvent.error(image)
      rerender(<Avatar id="u1" name="Anna Smith" src="/b.png" />)

      expect(avatar).toHaveAttribute('data-image', 'loading')
      expect(getImage(avatar)).toHaveAttribute('src', '/b.png')
    })
  })

  describe('shape', () => {
    test('is a circle by default', () => {
      render(<Avatar id="u1" name="Anna Smith" />)

      expect(screen.getByRole('img')).toHaveAttribute('data-shape', 'circle')
    })

    test('is a square on request', () => {
      render(<Avatar id="u1" name="Atrium" shape="square" />)

      expect(screen.getByRole('img')).toHaveAttribute('data-shape', 'square')
    })
  })
})

describe('Avatar size', () => {
  test('is medium by default', () => {
    render(<Avatar id="u1" name="Anna Smith" />)

    expect(screen.getByRole('img')).toHaveAttribute('data-size', 'md')
  })

  test.each(['sm', 'lg'] as const)('is %s on request', (size) => {
    render(<Avatar id="u1" name="Anna Smith" size={size} />)

    expect(screen.getByRole('img')).toHaveAttribute('data-size', size)
  })
})
