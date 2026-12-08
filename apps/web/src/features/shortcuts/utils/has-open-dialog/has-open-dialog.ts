const OPEN_DIALOG_SELECTOR = 'dialog[open]'

export function hasOpenDialog() {
  return document.querySelector(OPEN_DIALOG_SELECTOR) !== null
}
