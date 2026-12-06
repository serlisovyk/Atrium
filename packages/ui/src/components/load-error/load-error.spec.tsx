import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { LoadError } from './load-error'

function renderLoadError() {
  const onRetry = vi.fn()

  render(
    <LoadError
      message="Could not load the members"
      retryLabel="Try again"
      onRetry={onRetry}
    />,
  )

  return { onRetry }
}

describe('LoadError', () => {
  test('shows the message in an alert', () => {
    renderLoadError()

    expect(screen.getByRole('alert')).toHaveTextContent('Could not load the members')
  })

  test('the retry button calls onRetry on click', () => {
    const { onRetry } = renderLoadError()

    fireEvent.click(screen.getByRole('button', { name: 'Try again' }))

    expect(onRetry).toHaveBeenCalledOnce()
  })
})
