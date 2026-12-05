import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Spinner } from './spinner'

describe('Spinner', () => {
  test('is a status with the label as its name', () => {
    render(<Spinner label="Loading" />)

    expect(screen.getByRole('status', { name: 'Loading' })).toBeInTheDocument()
  })
})
