import type { EditingDocument, TextareaEdit } from '../../types'

export function editTextarea(textarea: HTMLTextAreaElement, edit: TextareaEdit) {
  const { start, end, text } = edit

  const editingDocument: Partial<EditingDocument> = document

  if (document.activeElement === textarea) {
    textarea.setSelectionRange(start, end)

    const command = text === '' ? 'delete' : 'insertText'

    if (editingDocument.execCommand?.(command, false, text)) return
  }

  textarea.setRangeText(text, start, end)
  textarea.dispatchEvent(new Event('input', { bubbles: true }))
}
