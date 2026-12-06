import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Logo } from './logo'

describe('Logo', () => {
  test('shows the app name as text next to a decorative mark', () => {
    const { container } = render(<Logo />)

    expect(screen.getByText('Atrium')).toBeInTheDocument()
    expect(container.querySelector('svg')).toHaveAttribute('aria-hidden', 'true')
  })
})
