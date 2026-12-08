import { render } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Skeleton } from './skeleton'

describe('Skeleton', () => {
  test('is hidden from assistive technology', () => {
    const { container } = render(<Skeleton />)

    expect(container.firstElementChild).toHaveAttribute('aria-hidden', 'true')
  })

  test('is a line unless told otherwise', () => {
    const { container } = render(<Skeleton />)

    expect(container.firstElementChild).toHaveAttribute('data-shape', 'line')
  })

  test.each(['line', 'circle', 'block'] as const)(
    'renders the %s shape',
    (shape) => {
      const { container } = render(<Skeleton shape={shape} />)

      expect(container.firstElementChild).toHaveAttribute('data-shape', shape)
    },
  )
})
