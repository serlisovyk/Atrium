import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { findHelpSection } from '@features/help'
import { i18n } from '@shared/i18n'
import { HelpSectionPage } from '@pages/help-section-page'

function HelpSectionRoute() {
  const { section } = Route.useParams()

  return <HelpSectionPage id={section} />
}

export const Route = createFileRoute('/help/$section')({
  head: ({ matches, params }) => {
    const section = findHelpSection(params.section)

    if (!section) return getPageHead(matches, i18n.t('titles.notFound'))

    return getPageHead(matches, i18n.t(section.titleKey), i18n.t('titles.help'))
  },
  component: HelpSectionRoute,
})
