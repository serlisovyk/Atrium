import { DEFAULT_LANGUAGE } from '../../constants'
import type { Language } from '../../types'

export function getLocalizedText(
  texts: Record<string, string>,
  name: string,
  language: Language,
) {
  const text = texts[`../content/${language}/${name}.md`]

  return text ?? texts[`../content/${DEFAULT_LANGUAGE}/${name}.md`] ?? ''
}
