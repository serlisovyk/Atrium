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
  afterEach(() => {
    vi.restoreAllMocks()
  })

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

  test('showModal sets open and close removes it', () => {
    const dialog = document.createElement('dialog')

    dialog.showModal()
    expect(dialog).toHaveAttribute('open')

    dialog.close()
    expect(dialog).not.toHaveAttribute('open')
  })

  test('does not replace a method that already exists', () => {
    const existing = vi.fn()
    vi.spyOn(HTMLElement.prototype, 'showPopover').mockImplementation(existing)

    installBrowserStubs()
    document.createElement('div').showPopover()

    expect(existing).toHaveBeenCalledOnce()
  })
})
