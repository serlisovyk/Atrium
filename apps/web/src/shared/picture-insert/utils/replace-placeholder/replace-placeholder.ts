import { findUploadPlaceholder } from '@shared/utils/find-upload-placeholder'
import { editTextarea } from '../edit-textarea'
import { shiftPosition } from '../shift-position'

export function replacePlaceholder(
  textarea: HTMLTextAreaElement,
  key: string,
  text: string,
) {
  const range = findUploadPlaceholder(textarea.value, key)

  if (!textarea.isConnected || !range) return

  const isLineRemoved = text === '' && textarea.value[range.end] === '\n'
  const end = isLineRemoved ? range.end + 1 : range.end
  const edit = { start: range.start, end, text }

  const { selectionStart, selectionEnd, scrollTop } = textarea

  editTextarea(textarea, edit)

  textarea.setSelectionRange(
    shiftPosition(selectionStart, edit),
    shiftPosition(selectionEnd, edit),
  )
  textarea.scrollTop = scrollTop
}
