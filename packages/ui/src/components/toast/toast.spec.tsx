import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Toast } from './toast'

function advance(milliseconds: number) {
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  test('announces its message as a status', () => {
    render(
      <Toast message="Workspace created" closeLabel="Close" onClose={vi.fn()} />,
    )

    expect(screen.getByRole('status')).toHaveTextContent('Workspace created')
  })

  test('closes by itself after 5 seconds by default', () => {
    const onClose = vi.fn()
    render(<Toast message="Saved" closeLabel="Close" onClose={onClose} />)

    advance(4999)
    expect(onClose).not.toHaveBeenCalled()

    advance(1)
    expect(onClose).toHaveBeenCalledOnce()
  })

  test('closes after the given duration', () => {
    const onClose = vi.fn()
    render(
      <Toast message="Saved" closeLabel="Close" duration={1000} onClose={onClose} />,
    )

    advance(1000)

    expect(onClose).toHaveBeenCalledOnce()
  })

  test('closes from the close button', () => {
    const onClose = vi.fn()
    render(<Toast message="Saved" closeLabel="Close" onClose={onClose} />)

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(onClose).toHaveBeenCalledOnce()
  })

  test('does not call onClose after it was unmounted', () => {
    const onClose = vi.fn()
    const { unmount } = render(
      <Toast message="Saved" closeLabel="Close" onClose={onClose} />,
    )

    unmount()
    advance(5000)

    expect(onClose).not.toHaveBeenCalled()
  })

  test('keeps the timer when only onClose changes', () => {
    const firstOnClose = vi.fn()
    const secondOnClose = vi.fn()
    const { rerender } = render(
      <Toast message="Saved" closeLabel="Close" onClose={firstOnClose} />,
    )

    advance(3000)
    rerender(<Toast message="Saved" closeLabel="Close" onClose={secondOnClose} />)
    advance(2000)

    expect(firstOnClose).not.toHaveBeenCalled()
    expect(secondOnClose).toHaveBeenCalledOnce()
  })
})
