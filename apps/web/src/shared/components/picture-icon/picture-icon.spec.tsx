import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { PictureIcon } from './picture-icon'

const SRC = 'http://storage.test/atrium/icons/a.webp'

describe('PictureIcon', () => {
  test('is a small square picture that says nothing beside a name', () => {
    render(<PictureIcon id="p1" name="Website" src={SRC} />)

    expect(screen.queryByRole('img')).not.toBeInTheDocument()

    const picture = screen.getByRole('img', { hidden: true })

    expect(picture).toHaveAttribute('data-shape', 'square')
    expect(picture).toHaveAttribute('data-size', 'sm')
    expect(picture.querySelector('img')).toHaveAttribute('src', SRC)
  })

  test('is larger on request', () => {
    render(<PictureIcon id="p1" name="Website" src={SRC} size="md" />)

    expect(screen.getByRole('img', { hidden: true })).toHaveAttribute(
      'data-size',
      'md',
    )
  })
})
