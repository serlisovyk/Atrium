import { useTranslation } from 'react-i18next'
import { HELP_SECTIONS } from '../../constants'
import { getHelpHeadings, getHelpText, searchHelp } from '../../utils'
import { useHelpLanguage } from '../use-help-language'
import { useHelpQuery } from '../use-help-query'

export function useHelpResults() {
  const { t } = useTranslation()

  const language = useHelpLanguage()

  const query = useHelpQuery()

  const sections = HELP_SECTIONS.map(({ id, titleKey }) => ({
    id,
    title: t(titleKey),
    headings: getHelpHeadings(getHelpText(id, language)),
  }))

  const results = searchHelp(sections, query).flatMap(({ id, headings }) => {
    const section = HELP_SECTIONS.find((item) => item.id === id)

    return section ? [{ section, headings }] : []
  })

  return { query, results }
}
