import { WHITESPACE_PATTERN } from '../../constants'

function getFirstLetter(word: string) {
  const firstLetter = Array.from(word).at(0) ?? ''

  return firstLetter.toLocaleUpperCase()
}

export function getInitials(name: string) {
  const words = name.split(WHITESPACE_PATTERN).filter(Boolean)

  const lastIndex = words.length - 1
  const edgeWords = lastIndex > 0 ? [words[0], words[lastIndex]] : words

  const letters = edgeWords.map((word) => getFirstLetter(word ?? ''))

  return letters.join('')
}
