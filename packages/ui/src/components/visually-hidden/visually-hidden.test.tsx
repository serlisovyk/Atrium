import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { VisuallyHidden } from './visually-hidden'

describe('VisuallyHidden', () => {
  test('keeps its text in the accessibility tree', () => {
    render(<VisuallyHidden>Close menu</VisuallyHidden>)

    expect(screen.getByText('Close menu')).toBeInTheDocument()
  })
})
