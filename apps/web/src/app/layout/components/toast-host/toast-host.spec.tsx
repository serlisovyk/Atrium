import { act, fireEvent, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { Dialog } from '@atrium/ui'
import { useToastStore } from '@shared/toast'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { ToastHost } from './toast-host'

afterEach(() => {
  vi.useRealTimers()
  useToastStore.getState().close()
})

const POPOVER_OPEN_ATTRIBUTE = 'data-popover-open'

function DialogWithToast(props: { isOpen: boolean; onClose?: () => void }) {
  const { isOpen, onClose = () => undefined } = props

  return (
    <>
      <Dialog
        title="Task"
        closeLabel="Close dialog"
        isOpen={isOpen}
        onClose={onClose}
      >
        <button type="button">Start</button>
      </Dialog>
      <ToastHost />
    </>
  )
}

async function flushObserver() {
  await act(async () => {
    await Promise.resolve()
  })
}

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

  describe('action', () => {
    test('shows the action as a button and runs it, closing the message', () => {
      const onClick = vi.fn()

      useToastStore.getState().showWithAction('Deleted', { label: 'Undo', onClick })

      render(<ToastHost />)

      fireEvent.click(screen.getByRole('button', { name: 'Undo' }))

      expect(onClick).toHaveBeenCalledTimes(1)
      expect(useToastStore.getState().message).toBeNull()
    })

    test('keeps the message for the duration of the action', () => {
      vi.useFakeTimers()
      useToastStore.getState().showWithAction('Deleted', {
        label: 'Undo',
        duration: 8000,
        onClick: () => undefined,
      })

      render(<ToastHost />)

      act(() => {
        vi.advanceTimersByTime(7000)
      })

      expect(screen.getByRole('status')).toHaveTextContent('Deleted')

      act(() => {
        vi.advanceTimersByTime(1500)
      })

      expect(screen.queryByRole('status')).toBeNull()
    })

    test('has no action button for a plain message', () => {
      useToastStore.getState().show('Saved')

      render(<ToastHost />)

      expect(screen.getAllByRole('button')).toHaveLength(1)
    })
  })

  describe('link', () => {
    const LINK = { label: 'Відкрити', href: '/workspaces/ada-lab' }

    test('shows the link of the message next to it', async () => {
      useToastStore.getState().show('Saved', LINK)

      await renderWithRouter(<ToastHost />)

      expect(screen.getByRole('link', { name: 'Відкрити' })).toHaveAttribute(
        'href',
        '/workspaces/ada-lab',
      )
    })

    test('has no link for a message without one', () => {
      useToastStore.getState().show('Saved')

      render(<ToastHost />)

      expect(screen.queryByRole('link')).toBeNull()
    })

    test('takes a plain click to the router and leaves a modified click to the browser', async () => {
      useToastStore.getState().show('Saved', LINK)

      await renderWithRouter(<ToastHost />)

      const link = screen.getByRole('link', { name: 'Відкрити' })

      expect(fireEvent.click(link, { ctrlKey: true })).toBe(true)
      expect(fireEvent.click(link)).toBe(false)
    })

    test('drops the link when the next message has none', async () => {
      useToastStore.getState().show('Saved', LINK)

      await renderWithRouter(<ToastHost />)

      act(() => useToastStore.getState().show('Deleted'))

      expect(screen.getByRole('status')).toHaveTextContent('Deleted')
      expect(screen.queryByRole('link')).toBeNull()
    })
  })

  describe('over a modal dialog', () => {
    const LINK = { label: 'Відкрити', href: '/workspaces/ada-lab' }

    test('is a popover of the layout while no dialog is open', () => {
      useToastStore.getState().show('Saved')

      render(<DialogWithToast isOpen={false} />)

      const host = screen.getByRole('status').parentElement

      expect(host).toHaveAttribute('popover', 'manual')
      expect(host).toHaveAttribute(POPOVER_OPEN_ATTRIBUTE)
      expect(host?.closest('dialog')).toBeNull()
    })

    test('goes into the open dialog, as a shown popover', async () => {
      useToastStore.getState().show('Saved')

      render(<DialogWithToast isOpen />)
      await flushObserver()

      const host = screen.getByRole('status').parentElement

      expect(host?.closest('dialog')).toBe(document.querySelector('dialog'))
      expect(host).toHaveAttribute(POPOVER_OPEN_ATTRIBUTE)
      expect(screen.getByRole('status')).toHaveTextContent('Saved')
    })

    test('lets the link and the close button be focused and clicked', async () => {
      useToastStore.getState().show('Saved', LINK)

      await renderWithRouter(<DialogWithToast isOpen />)
      await flushObserver()

      const link = screen.getByRole('link', { name: 'Відкрити' })
      const close = screen.getByRole('button', { name: 'Закрити' })

      expect(link.closest('dialog')).not.toBeNull()

      link.focus()

      expect(link).toHaveFocus()

      close.focus()

      expect(close).toHaveFocus()

      fireEvent.click(close)

      expect(useToastStore.getState().message).toBeNull()
    })

    test('keeps the message while it is hovered or focused', async () => {
      vi.useFakeTimers()
      useToastStore.getState().show('Saved', LINK)

      await renderWithRouter(<DialogWithToast isOpen />)
      await act(async () => {
        await vi.advanceTimersByTimeAsync(0)
      })

      const status = screen.getByRole('status')

      fireEvent.mouseEnter(status)
      act(() => {
        vi.advanceTimersByTime(10_000)
      })

      expect(screen.getByRole('status')).toHaveTextContent('Saved')

      fireEvent.mouseLeave(status)
      fireEvent.focus(screen.getByRole('link', { name: 'Відкрити' }))
      act(() => {
        vi.advanceTimersByTime(10_000)
      })

      expect(screen.getByRole('status')).toHaveTextContent('Saved')
    })

    test('does not take the focus from the dialog and leaves Escape to it', async () => {
      const onClose = vi.fn()

      render(<DialogWithToast isOpen onClose={onClose} />)
      screen.getByRole('button', { name: 'Start' }).focus()
      act(() => useToastStore.getState().show('Saved'))
      await flushObserver()

      expect(screen.getByRole('button', { name: 'Start' })).toHaveFocus()

      fireEvent.keyDown(screen.getByRole('button', { name: 'Закрити' }), {
        key: 'Escape',
      })

      expect(onClose).toHaveBeenCalledTimes(1)
    })

    test('moves into a dialog that opens later and out when it closes', async () => {
      useToastStore.getState().show('Saved')

      const { rerender } = render(<DialogWithToast isOpen={false} />)

      expect(screen.getByRole('status').closest('dialog')).toBeNull()

      rerender(<DialogWithToast isOpen />)
      await flushObserver()

      expect(screen.getByRole('status').closest('dialog')).not.toBeNull()

      rerender(<DialogWithToast isOpen={false} />)
      await flushObserver()

      expect(screen.getByRole('status').closest('dialog')).toBeNull()
      expect(screen.getByRole('status').parentElement).toHaveAttribute(
        POPOVER_OPEN_ATTRIBUTE,
      )
    })

    test('is shown again for every new message', () => {
      const showPopover = vi.spyOn(HTMLElement.prototype, 'showPopover')

      render(<ToastHost />)

      act(() => useToastStore.getState().show('Saved'))
      act(() => useToastStore.getState().show('Deleted'))

      expect(showPopover).toHaveBeenCalledTimes(2)

      showPopover.mockRestore()
    })
  })
})
