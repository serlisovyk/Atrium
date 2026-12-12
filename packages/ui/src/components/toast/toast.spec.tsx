import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { Toast } from './toast'

function advance(milliseconds: number) {
  act(() => {
    vi.advanceTimersByTime(milliseconds)
  })
}

describe('Toast', () => {
  beforeEach(() => vi.useFakeTimers())

  afterEach(() => vi.useRealTimers())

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

  test('shows the action next to its message', () => {
    render(
      <Toast
        message="Saved"
        closeLabel="Close"
        action={<a href="/task">Open</a>}
        onClose={vi.fn()}
      />,
    )

    expect(screen.getByRole('link', { name: 'Open' })).toHaveAttribute(
      'href',
      '/task',
    )
    expect(screen.getByRole('status')).toContainElement(
      screen.getByRole('link', { name: 'Open' }),
    )
  })

  describe('while it is being used', () => {
    const renderWithAction = (onClose = vi.fn()) => {
      render(
        <Toast
          message="Saved"
          closeLabel="Close"
          action={<a href="/task">Open</a>}
          onClose={onClose}
        />,
      )

      return { onClose, toast: screen.getByRole('status') }
    }

    test('stays open past its duration while the pointer is over it, and counts again after', () => {
      const { onClose, toast } = renderWithAction()

      fireEvent.mouseEnter(toast)
      advance(20_000)

      expect(onClose).not.toHaveBeenCalled()

      fireEvent.mouseLeave(toast)
      advance(4999)

      expect(onClose).not.toHaveBeenCalled()

      advance(1)

      expect(onClose).toHaveBeenCalledOnce()
    })

    test('stays open past its duration while something inside has focus, and counts again after', () => {
      const { onClose } = renderWithAction()

      const link = screen.getByRole('link', { name: 'Open' })

      fireEvent.focus(link)
      advance(20_000)

      expect(onClose).not.toHaveBeenCalled()

      fireEvent.blur(link)
      advance(5000)

      expect(onClose).toHaveBeenCalledOnce()
    })

    test('keeps waiting while focus moves inside it', () => {
      const { onClose } = renderWithAction()

      const link = screen.getByRole('link', { name: 'Open' })

      const close = screen.getByRole('button', { name: 'Close' })

      fireEvent.focus(link)
      fireEvent.blur(link, { relatedTarget: close })
      advance(20_000)

      expect(onClose).not.toHaveBeenCalled()
    })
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

describe('Toast exit', () => {
  beforeEach(() => vi.useFakeTimers())

  afterEach(() => vi.useRealTimers())

  const getToast = () => screen.getByRole('status', { hidden: true })

  const renderClosing = (transitionDuration: string, onExited = vi.fn()) => {
    const props = {
      message: 'Saved',
      closeLabel: 'Close',
      onClose: vi.fn(),
      onExited,
    }
    const { rerender } = render(<Toast {...props} />)

    getToast().style.transitionDuration = transitionDuration
    rerender(<Toast {...props} isOpen={false} />)
  }

  test('is hidden from the page and the accessibility tree when closed', () => {
    renderClosing('0.2s')

    expect(getToast()).toHaveAttribute('hidden')
    expect(screen.queryByRole('status')).not.toBeInTheDocument()
  })

  test('does not start its timer while closed', () => {
    const onClose = vi.fn()
    render(
      <Toast message="Saved" closeLabel="Close" isOpen={false} onClose={onClose} />,
    )

    advance(5000)

    expect(onClose).not.toHaveBeenCalled()
  })

  test('starts its timer again when it opens again', () => {
    const onClose = vi.fn()
    const { rerender } = render(
      <Toast message="Saved" closeLabel="Close" isOpen={false} onClose={onClose} />,
    )

    rerender(<Toast message="Saved" closeLabel="Close" onClose={onClose} />)
    advance(5000)

    expect(onClose).toHaveBeenCalledOnce()
  })

  test('reports the exit when its transition has ended', () => {
    const onExited = vi.fn()
    renderClosing('0.2s, 0.2s', onExited)

    expect(onExited).not.toHaveBeenCalled()

    fireEvent.transitionEnd(getToast())

    expect(onExited).toHaveBeenCalled()
  })

  test('reports the exit at once when nothing animates', () => {
    const onExited = vi.fn()
    renderClosing('0s, 0s', onExited)

    expect(onExited).toHaveBeenCalledOnce()
  })

  test('does not report an exit while it is open', () => {
    const onExited = vi.fn()
    render(
      <Toast
        message="Saved"
        closeLabel="Close"
        onClose={vi.fn()}
        onExited={onExited}
      />,
    )
    getToast().style.transitionDuration = '0.2s'

    fireEvent.transitionEnd(getToast())

    expect(onExited).not.toHaveBeenCalled()
  })
})
