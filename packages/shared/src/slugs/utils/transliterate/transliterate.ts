import {
  APOSTROPHE_PATTERN,
  TRANSLITERATION,
  WORD_CHARACTER_PATTERN,
  WORD_START_TRANSLITERATION,
  ZGH_LETTER,
  ZGH_PREVIOUS_LETTER,
  ZGH_TRANSLITERATION,
} from '@/slugs/constants'

function transliterateLetter(
  letter: string,
  previousLetter: string | undefined,
): string {
  const isWordStart = !previousLetter || !WORD_CHARACTER_PATTERN.test(previousLetter)

  const wordStartForm = WORD_START_TRANSLITERATION[letter]

  if (isWordStart && wordStartForm) return wordStartForm

  const isZgh = letter === ZGH_LETTER && previousLetter === ZGH_PREVIOUS_LETTER

  if (isZgh) return ZGH_TRANSLITERATION

  const innerForm = TRANSLITERATION[letter]

  return innerForm ?? letter
}

export function transliterate(text: string): string {
  const letters = Array.from(text.toLowerCase().replace(APOSTROPHE_PATTERN, ''))

  return letters
    .map((letter, index) => transliterateLetter(letter, letters[index - 1]))
    .join('')
}
