export function wrapIndex(index: number, length: number) {
  if (index >= length) return 0
  if (index < 0) return length - 1

  return index
}
