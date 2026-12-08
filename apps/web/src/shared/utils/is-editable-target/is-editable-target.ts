import { EDITABLE_SELECTOR } from '@shared/constants'

export function isEditableTarget(target: EventTarget | null) {
  return target instanceof Element && target.closest(EDITABLE_SELECTOR) !== null
}
