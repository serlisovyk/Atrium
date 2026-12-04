const POPOVER_OPEN_ATTRIBUTE = 'data-popover-open'
const DIALOG_OPEN_ATTRIBUTE = 'open'
const POPOVER_STYLE_ID = 'atrium-popover-stub-style'
const POPOVER_OPEN_STYLE = `[popover][${POPOVER_OPEN_ATTRIBUTE}] { display: block; }`

class StubToggleEvent extends Event {
  readonly newState: string
  readonly oldState: string

  constructor(newState: string, oldState: string) {
    super('toggle')
    this.newState = newState
    this.oldState = oldState
  }
}

function setPopoverOpen(element: HTMLElement, isOpen: boolean) {
  const wasOpen = element.hasAttribute(POPOVER_OPEN_ATTRIBUTE)

  if (wasOpen === isOpen) return

  element.toggleAttribute(POPOVER_OPEN_ATTRIBUTE, isOpen)
  element.dispatchEvent(
    new StubToggleEvent(isOpen ? 'open' : 'closed', wasOpen ? 'open' : 'closed'),
  )
}

function installPopoverOpenStyle() {
  if (document.getElementById(POPOVER_STYLE_ID)) return

  const style = document.createElement('style')

  style.id = POPOVER_STYLE_ID
  style.textContent = POPOVER_OPEN_STYLE
  document.head.append(style)
}

export function installBrowserStubs(): void {
  installPopoverOpenStyle()

  if (!Object.hasOwn(HTMLElement.prototype, 'showPopover')) {
    HTMLElement.prototype.showPopover = function showPopover(this: HTMLElement) {
      setPopoverOpen(this, true)
    }
  }

  if (!Object.hasOwn(HTMLElement.prototype, 'hidePopover')) {
    HTMLElement.prototype.hidePopover = function hidePopover(this: HTMLElement) {
      setPopoverOpen(this, false)
    }
  }

  if (!Object.hasOwn(HTMLElement.prototype, 'togglePopover')) {
    HTMLElement.prototype.togglePopover = function togglePopover(
      this: HTMLElement,
      force?: boolean,
    ) {
      const shouldOpen = force ?? !this.hasAttribute(POPOVER_OPEN_ATTRIBUTE)

      setPopoverOpen(this, shouldOpen)

      return shouldOpen
    }
  }

  if (!Object.hasOwn(HTMLDialogElement.prototype, 'showModal')) {
    HTMLDialogElement.prototype.showModal = function showModal(
      this: HTMLDialogElement,
    ) {
      this.setAttribute(DIALOG_OPEN_ATTRIBUTE, '')
    }
  }

  if (!Object.hasOwn(HTMLDialogElement.prototype, 'close')) {
    HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
      this.removeAttribute(DIALOG_OPEN_ATTRIBUTE)
    }
  }
}
