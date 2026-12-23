import type { TextareaEdit } from '../../types'

export function shiftPosition(position: number, edit: TextareaEdit) {
  const { start, end, text } = edit

  if (position <= start) return position

  if (position >= end) return position + text.length - (end - start)

  return start + text.length
}
