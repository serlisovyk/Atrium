export function toTaskKey(text: string) {
  const [word = ''] = text.trim().split(/\s+/u)

  return word.toUpperCase()
}
