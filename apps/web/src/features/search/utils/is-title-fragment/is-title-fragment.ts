import type { SearchTask } from '@atrium/shared'

export function isTitleFragment({ title, fragment }: SearchTask) {
  const text = fragment.map((piece) => piece.text).join('')

  return text === title
}
