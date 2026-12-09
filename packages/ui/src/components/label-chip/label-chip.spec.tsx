import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { LabelChip } from './label-chip'

describe('LabelChip', () => {
  test('renders the name', () => {
    render(<LabelChip name="bug" color="red" />)

    expect(screen.getByText('bug')).toBeInTheDocument()
  })

  test('marks the dot with the colour and hides it from assistive technology', () => {
    const { container } = render(<LabelChip name="bug" color="red" />)

    const dot = container.querySelector('[data-color]')

    expect(dot).toHaveAttribute('data-color', 'red')
    expect(dot).toHaveAttribute('aria-hidden', 'true')
  })

  test('sets no native title, a tooltip belongs to the caller', () => {
    render(<LabelChip name="a very long label name" color="blue" />)

    expect(screen.getByText('a very long label name')).not.toHaveAttribute('title')
  })
})
