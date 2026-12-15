import type { Language } from '@shared/i18n'
import type { HelpSectionId } from '@shared/types'
import { HELP_TEXTS } from '../../constants'

const FALLBACK_LANGUAGE: Language = 'uk'

export function getHelpText(
  section: HelpSectionId,
  language: Language,
  texts: Record<string, string> = HELP_TEXTS,
) {
  const text = texts[`../content/${language}/${section}.md`]

  return text ?? texts[`../content/${FALLBACK_LANGUAGE}/${section}.md`] ?? ''
}
