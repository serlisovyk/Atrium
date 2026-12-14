import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { HelpPage } from '@pages/help-page'

export const Route = createFileRoute('/help/')({
  head: ({ matches }) => getPageHead(matches, i18n.t('titles.help')),
  component: HelpPage,
})
