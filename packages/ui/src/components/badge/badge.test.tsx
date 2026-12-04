import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Badge } from './badge'

describe('Badge', () => {
  test('renders its text', () => {
    render(<Badge>soon</Badge>)

    expect(screen.getByText('soon')).toBeInTheDocument()
  })
})
