import { fireEvent, render, screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { ConfirmDialog } from './confirm-dialog'

function renderConfirmDialog(isOpen: boolean) {
  const onConfirm = vi.fn()
  const onClose = vi.fn()

  render(
    <ConfirmDialog
      title="Remove the member?"
      description="Ann will lose access."
      confirmLabel="Remove"
      cancelLabel="Cancel"
      closeLabel="Close"
      isOpen={isOpen}
      onConfirm={onConfirm}
      onClose={onClose}
    />,
  )

  return { onConfirm, onClose }
}

describe('ConfirmDialog', () => {
  test('shows the title and the description', () => {
    renderConfirmDialog(true)

    expect(
      screen.getByRole('dialog', { name: 'Remove the member?' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Ann will lose access.')).toBeInTheDocument()
  })

  test('is a narrow dialog', () => {
    renderConfirmDialog(true)

    expect(screen.getByRole('dialog')).toHaveAttribute('data-size', 'narrow')
  })

  test('is not shown and renders no body while closed', () => {
    renderConfirmDialog(false)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText('Ann will lose access.')).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: 'Remove' })).not.toBeInTheDocument()
  })

  test('confirm calls onConfirm, then onClose', () => {
    const calls: string[] = []

    render(
      <ConfirmDialog
        title="Remove the member?"
        description="Ann will lose access."
        confirmLabel="Remove"
        cancelLabel="Cancel"
        closeLabel="Close"
        isOpen
        onConfirm={() => calls.push('confirm')}
        onClose={() => calls.push('close')}
      />,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Remove' }))

    expect(calls).toEqual(['confirm', 'close'])
  })

  test('cancel calls only onClose', () => {
    const { onConfirm, onClose } = renderConfirmDialog(true)

    fireEvent.click(screen.getByRole('button', { name: 'Cancel' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  test('Escape calls only onClose', () => {
    const { onConfirm, onClose } = renderConfirmDialog(true)

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

    expect(onClose).toHaveBeenCalledOnce()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  test('the close button calls only onClose', () => {
    const { onConfirm, onClose } = renderConfirmDialog(true)

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(onConfirm).not.toHaveBeenCalled()
  })

  test('starts on the cancel button, not on the confirmation', () => {
    renderConfirmDialog(true)

    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
  })
})
