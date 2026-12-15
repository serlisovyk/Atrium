import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { PrivacyPage } from '@pages/privacy-page'

export const Route = createFileRoute('/privacy/')({
  head: ({ matches }) => getPageHead(matches, i18n.t('titles.privacy')),
  component: PrivacyPage,
})
