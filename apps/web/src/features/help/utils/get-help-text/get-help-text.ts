import { getLocalizedText, type Language } from '@shared/i18n'
import type { HelpSectionId } from '@shared/types'
import { HELP_TEXTS } from '../../constants'

export function getHelpText(
  section: HelpSectionId,
  language: Language,
  texts: Record<string, string> = HELP_TEXTS,
) {
  return getLocalizedText(texts, section, language)
}
