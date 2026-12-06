import { EDITABLE_SELECTOR } from '../../constants'

export function isEditableTarget(target: EventTarget | null) {
  return target instanceof Element && target.closest(EDITABLE_SELECTOR) !== null
}
