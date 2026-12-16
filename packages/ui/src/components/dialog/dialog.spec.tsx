import { fireEvent, render, screen } from '@testing-library/react'
import { useState, type ReactNode } from 'react'
import { describe, expect, test, vi } from 'vitest'
import { Dialog } from './dialog'

function OpenerHarness() {
  const [isOpen, setIsOpen] = useState(false)

  return (
    <>
      <button type="button" onClick={() => setIsOpen(true)}>
        Open
      </button>
      <Dialog
        title="Create workspace"
        closeLabel="Close"
        isOpen={isOpen}
        onClose={() => setIsOpen(false)}
      >
        <p>Body</p>
      </Dialog>
    </>
  )
}

function renderDialog(isOpen: boolean, onClose = vi.fn()) {
  return render(
    <Dialog
      title="Create workspace"
      closeLabel="Close"
      isOpen={isOpen}
      onClose={onClose}
    >
      <p>Body</p>
    </Dialog>,
  )
}

function renderWithBody(body: ReactNode) {
  render(
    <Dialog title="Create workspace" closeLabel="Close" isOpen onClose={vi.fn()}>
      {body}
    </Dialog>,
  )
}

describe('Dialog', () => {
  test('is not shown and renders no body while closed', () => {
    renderDialog(false)

    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(screen.queryByText('Body')).not.toBeInTheDocument()
  })

  test('opens as a modal named by its title', () => {
    renderDialog(true)

    expect(
      screen.getByRole('dialog', { name: 'Create workspace' }),
    ).toBeInTheDocument()
    expect(screen.getByText('Body')).toBeInTheDocument()
  })

  test('is medium by default', () => {
    renderDialog(true)

    expect(screen.getByRole('dialog')).toHaveAttribute('data-size', 'medium')
  })

  test.each(['narrow', 'medium', 'wide'] as const)(
    'writes the %s size into its markup',
    (size) => {
      render(
        <Dialog
          title="Create workspace"
          closeLabel="Close"
          size={size}
          isOpen
          onClose={vi.fn()}
        >
          <p>Body</p>
        </Dialog>,
      )

      expect(screen.getByRole('dialog')).toHaveAttribute('data-size', size)
    },
  )

  test('is centered by default', () => {
    renderDialog(true)

    expect(screen.getByRole('dialog')).toHaveAttribute('data-placement', 'center')
  })

  test.each(['center', 'top'] as const)(
    'writes the %s placement into its markup',
    (placement) => {
      render(
        <Dialog
          title="Search"
          closeLabel="Close"
          placement={placement}
          isOpen
          onClose={vi.fn()}
        >
          <p>Body</p>
        </Dialog>,
      )

      expect(screen.getByRole('dialog')).toHaveAttribute('data-placement', placement)
    },
  )

  test('renders its header content between the title and the close button', () => {
    render(
      <Dialog
        title="WEB-12"
        headerContent={<a href="/parent">Parent task</a>}
        closeLabel="Close"
        isOpen
        onClose={vi.fn()}
      >
        <p>Body</p>
      </Dialog>,
    )

    const header = screen.getByRole('heading', { name: 'WEB-12' }).closest('header')

    expect(header).toContainElement(
      screen.getByRole('link', { name: 'Parent task' }),
    )
    expect(header).toContainElement(screen.getByRole('button', { name: 'Close' }))
  })

  test('renders the title as a level 2 heading', () => {
    renderDialog(true)

    expect(
      screen.getByRole('heading', { level: 2, name: 'Create workspace' }),
    ).toBeInTheDocument()
  })

  test('closes and calls onClose once from the close button', () => {
    const onClose = vi.fn()
    renderDialog(true, onClose)

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('closes and calls onClose once on Escape', () => {
    const onClose = vi.fn()
    renderDialog(true, onClose)

    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

    expect(onClose).toHaveBeenCalledOnce()
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('does not close when a dialog inside it closes', () => {
    const onClose = vi.fn()

    render(
      <Dialog title="Outer" closeLabel="Close outer" isOpen onClose={onClose}>
        <Dialog title="Inner" closeLabel="Close inner" isOpen onClose={vi.fn()}>
          <p>Inner body</p>
        </Dialog>
      </Dialog>,
    )

    fireEvent.click(screen.getByRole('button', { name: 'Close inner' }))

    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByRole('dialog', { name: 'Outer' })).toBeInTheDocument()
  })

  test('opens and closes when isOpen changes', () => {
    const { rerender } = renderDialog(false)

    rerender(
      <Dialog title="Create workspace" closeLabel="Close" isOpen onClose={vi.fn()}>
        <p>Body</p>
      </Dialog>,
    )
    screen.getByRole('dialog').focus()
    expect(screen.getByRole('dialog')).toHaveFocus()

    rerender(
      <Dialog
        title="Create workspace"
        closeLabel="Close"
        isOpen={false}
        onClose={vi.fn()}
      >
        <p>Body</p>
      </Dialog>,
    )
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  test('returns the focus to the button that opened it', () => {
    render(<OpenerHarness />)
    const opener = screen.getByRole('button', { name: 'Open' })
    opener.focus()

    fireEvent.click(opener)
    expect(screen.getByRole('dialog')).toBeInTheDocument()

    fireEvent.click(screen.getByRole('button', { name: 'Close' }))

    expect(opener).toHaveFocus()
  })

  test('returns the focus to the opener when it unmounts while open', () => {
    const opener = <button type="button">Open</button>

    const { rerender } = render(
      <>
        {opener}
        {null}
      </>,
      { reactStrictMode: true },
    )
    screen.getByRole('button', { name: 'Open' }).focus()

    rerender(
      <>
        {opener}
        <Dialog title="Task" closeLabel="Close" isOpen onClose={vi.fn()}>
          <p>Body</p>
        </Dialog>
      </>,
    )
    screen.getByRole('dialog').focus()
    expect(screen.getByRole('dialog')).toHaveFocus()

    rerender(
      <>
        {opener}
        {null}
      </>,
    )

    expect(screen.getByRole('button', { name: 'Open' })).toHaveFocus()
  })

  test('focuses the first control of the body, not the close button', () => {
    renderWithBody(
      <>
        <p>Intro</p>
        <input aria-label="Name" />
        <input aria-label="Slug" />
      </>,
    )

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
  })

  test('skips disabled controls when it looks for the first one', () => {
    renderWithBody(
      <>
        <button type="button" disabled>
          Off
        </button>
        <input aria-label="Name" />
      </>,
    )

    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveFocus()
  })

  test('prefers the control marked data-autofocus', () => {
    renderWithBody(
      <>
        <input aria-label="Name" />
        <button type="button" data-autofocus>
          Cancel
        </button>
      </>,
    )

    expect(screen.getByRole('button', { name: 'Cancel' })).toHaveFocus()
  })

  test('focuses the dialog when the body has nothing to focus', () => {
    renderWithBody(<p>Body</p>)

    expect(screen.getByRole('dialog')).toHaveFocus()
  })

  test('keeps the close button in the tab order', () => {
    renderWithBody(<input aria-label="Name" />)

    expect(screen.getByRole('button', { name: 'Close' })).not.toHaveAttribute(
      'tabindex',
      '-1',
    )
  })
})

describe('Dialog exit animation', () => {
  const getDialog = () => screen.getByRole('dialog', { hidden: true })

  const openAndClose = (transitionDuration: string) => {
    render(<OpenerHarness />)
    fireEvent.click(screen.getByRole('button', { name: 'Open' }))
    getDialog().style.transitionDuration = transitionDuration
    fireEvent.click(screen.getByRole('button', { name: 'Close' }))
  }

  test('keeps the body until the exit transition has ended', () => {
    openAndClose('0.2s, 0.2s')

    expect(screen.getByText('Body')).toBeInTheDocument()

    fireEvent.transitionEnd(getDialog())

    expect(screen.queryByText('Body')).not.toBeInTheDocument()
  })

  test('removes the body at once when nothing animates', () => {
    openAndClose('0s, 0s')

    expect(screen.queryByText('Body')).not.toBeInTheDocument()
  })

  test('keeps the body when it is opened again during the exit', () => {
    openAndClose('0.2s')

    fireEvent.click(screen.getByRole('button', { name: 'Open', hidden: true }))
    fireEvent.transitionEnd(getDialog())

    expect(screen.getByText('Body')).toBeInTheDocument()
  })
})
