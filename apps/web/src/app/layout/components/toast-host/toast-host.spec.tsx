import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { useToastStore } from '@shared/toast'
import { ToastHost } from './toast-host'

afterEach(() => {
  vi.useRealTimers()
  useToastStore.getState().close()
})

describe('ToastHost', () => {
  test('shows nothing without a message', () => {
    render(<ToastHost />)

    expect(screen.queryByRole('status')).toBeNull()
  })

  test('shows the message that is shown to the store', () => {
    render(<ToastHost />)

    act(() => useToastStore.getState().show('Saved'))

    expect(screen.getByRole('status')).toHaveTextContent('Saved')
  })

  test('hides the message with the close button', () => {
    useToastStore.getState().show('Saved')

    render(<ToastHost />)

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))

    expect(screen.queryByRole('status')).toBeNull()
    expect(useToastStore.getState().message).toBeNull()
  })

  test('hides the message by itself after a while', () => {
    vi.useFakeTimers()
    useToastStore.getState().show('Saved')

    render(<ToastHost />)

    act(() => {
      vi.advanceTimersByTime(10_000)
    })

    expect(screen.queryByRole('status')).toBeNull()
  })

  test('keeps the message on screen until its exit transition has ended', () => {
    useToastStore.getState().show('Saved')
    render(<ToastHost />)
    screen.getByRole('status').style.transitionDuration = '0.2s'

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))

    expect(screen.queryByRole('status')).toBeNull()
    expect(screen.getByRole('status', { hidden: true })).toHaveTextContent('Saved')

    fireEvent.transitionEnd(screen.getByRole('status', { hidden: true }))

    expect(screen.queryByRole('status', { hidden: true })).toBeNull()
  })

  test('shows a new message that arrives during the exit', () => {
    useToastStore.getState().show('Saved')
    render(<ToastHost />)
    screen.getByRole('status').style.transitionDuration = '0.2s'

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))
    act(() => useToastStore.getState().show('Deleted'))
    fireEvent.transitionEnd(screen.getByRole('status'))

    expect(screen.getByRole('status')).toHaveTextContent('Deleted')
  })
})
