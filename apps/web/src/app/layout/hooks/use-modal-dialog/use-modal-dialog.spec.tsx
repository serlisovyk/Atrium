import { act, render, renderHook } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Dialog } from '@atrium/ui'
import { useModalDialog } from './use-modal-dialog'

function renderDialogs(openIds: string[]) {
  return (
    <>
      {['first', 'second'].map((id) => (
        <Dialog
          key={id}
          title={id}
          closeLabel="Close"
          isOpen={openIds.includes(id)}
          onClose={() => undefined}
        >
          {id}
        </Dialog>
      ))}
    </>
  )
}

async function flushObserver() {
  await act(async () => {
    await Promise.resolve()
  })
}

function getDialog(name: string) {
  const dialog = Array.from(document.querySelectorAll('dialog')).find((item) =>
    item.textContent.includes(name),
  )

  if (!dialog) throw new Error(`No dialog ${name}`)

  return dialog
}

describe('useModalDialog', () => {
  test('is null while no dialog is open', () => {
    const { result } = renderHook(useModalDialog)

    expect(result.current).toBeNull()
  })

  test('returns a dialog that opens and drops it when it closes', async () => {
    const { result } = renderHook(useModalDialog)
    const { rerender } = render(renderDialogs([]))

    rerender(renderDialogs(['first']))
    await flushObserver()

    expect(result.current).toBe(getDialog('first'))

    rerender(renderDialogs([]))
    await flushObserver()

    expect(result.current).toBeNull()
  })

  test('takes the dialog opened last and goes back to the one under it', async () => {
    const { result } = renderHook(useModalDialog)
    const { rerender } = render(renderDialogs([]))

    rerender(renderDialogs(['second']))
    await flushObserver()
    rerender(renderDialogs(['second', 'first']))
    await flushObserver()

    expect(result.current).toBe(getDialog('first'))

    rerender(renderDialogs(['second']))
    await flushObserver()

    expect(result.current).toBe(getDialog('second'))
  })

  test('drops an open dialog that leaves the page', async () => {
    const { result } = renderHook(useModalDialog)
    const { rerender } = render(renderDialogs(['first']))

    await flushObserver()

    expect(result.current).toBe(getDialog('first'))

    rerender(<></>)
    await flushObserver()

    expect(result.current).toBeNull()
  })
})
