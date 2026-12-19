import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { ShowMoreButton } from './show-more-button'

describe('ShowMoreButton', () => {
  test('asks for the next page', () => {
    const onClick = vi.fn()

    render(<ShowMoreButton isLoading={false} onClick={onClick} />)

    fireEvent.click(screen.getByRole('button', { name: 'Показати ще' }))

    expect(onClick).toHaveBeenCalledOnce()
  })

  test('is disabled and shows a spinner while the page loads', () => {
    render(<ShowMoreButton isLoading onClick={vi.fn()} />)

    expect(screen.getByRole('button', { name: /Показати ще/ })).toBeDisabled()
    expect(screen.getByRole('status')).toBeInTheDocument()
  })
})
