import { afterEach, describe, expect, test, vi } from 'vitest'
import { installBrowserStubs } from './install-browser-stubs'

function listenToToggle(element: HTMLElement) {
  const states: unknown[] = []

  element.addEventListener('toggle', (event) => {
    if ('newState' in event) states.push(event.newState)
  })

  return states
}

describe('installBrowserStubs', () => {
  afterEach(() => vi.restoreAllMocks())

  test('showPopover marks the element open and dispatches toggle with the open state', () => {
    const element = document.createElement('div')
    const states = listenToToggle(element)

    element.showPopover()

    expect(element).toHaveAttribute('data-popover-open')
    expect(states).toEqual(['open'])
  })

  test('hidePopover removes the mark and dispatches toggle with the closed state', () => {
    const element = document.createElement('div')
    element.showPopover()
    const states = listenToToggle(element)

    element.hidePopover()

    expect(element).not.toHaveAttribute('data-popover-open')
    expect(states).toEqual(['closed'])
  })

  test('togglePopover flips the state both ways', () => {
    const element = document.createElement('div')
    const states = listenToToggle(element)

    const isOpenAfterFirst = element.togglePopover()
    const isOpenAfterSecond = element.togglePopover()

    expect(isOpenAfterFirst).toBe(true)
    expect(isOpenAfterSecond).toBe(false)
    expect(states).toEqual(['open', 'closed'])
  })

  test('togglePopover honours force', () => {
    const element = document.createElement('div')

    element.togglePopover(false)
    expect(element).not.toHaveAttribute('data-popover-open')

    element.togglePopover(true)
    expect(element).toHaveAttribute('data-popover-open')
  })

  test('scrollIntoView exists on an element so a component may call it', () => {
    const element = document.createElement('div')

    expect(() => element.scrollIntoView({ block: 'nearest' })).not.toThrow()
  })

  test('showModal sets open and close removes it', () => {
    const dialog = document.createElement('dialog')

    dialog.showModal()
    expect(dialog).toHaveAttribute('open')

    dialog.close()
    expect(dialog).not.toHaveAttribute('open')
  })

  test('close dispatches close once and ignores a dialog that is not open', () => {
    const dialog = document.createElement('dialog')
    const onClose = vi.fn()
    dialog.addEventListener('close', onClose)

    dialog.close()
    dialog.showModal()
    dialog.close()

    expect(onClose).toHaveBeenCalledOnce()
  })

  test('close returns the focus to the element that was focused on showModal', () => {
    const opener = document.createElement('button')
    const dialog = document.createElement('dialog')
    document.body.append(opener, dialog)
    opener.focus()

    dialog.showModal()
    opener.blur()
    dialog.close()

    expect(opener).toHaveFocus()
  })

  test('Escape cancels and closes an open modal', () => {
    const dialog = document.createElement('dialog')
    const onCancel = vi.fn()
    dialog.addEventListener('cancel', onCancel)
    dialog.showModal()

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

    expect(onCancel).toHaveBeenCalledOnce()
    expect(dialog).not.toHaveAttribute('open')
  })

  test('Escape leaves the modal open when cancel is prevented', () => {
    const dialog = document.createElement('dialog')
    dialog.addEventListener('cancel', (event) => event.preventDefault())
    dialog.showModal()

    dialog.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }))

    expect(dialog).toHaveAttribute('open')
  })

  test('Escape closes only the dialog it comes from, not the one around it', () => {
    const outer = document.createElement('dialog')
    const inner = document.createElement('dialog')

    outer.append(inner)
    document.body.append(outer)
    outer.showModal()
    inner.showModal()

    inner.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }),
    )

    expect(inner).not.toHaveAttribute('open')
    expect(outer).toHaveAttribute('open')

    outer.remove()
  })

  test('does not replace a method that already exists', () => {
    const existing = vi.fn()
    vi.spyOn(HTMLElement.prototype, 'showPopover').mockImplementation(existing)

    installBrowserStubs()
    document.createElement('div').showPopover()

    expect(existing).toHaveBeenCalledOnce()
  })
})
