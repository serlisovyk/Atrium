import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { SavedPage } from '@pages/saved-page'

export const Route = createFileRoute('/_account/saved')({
  head: ({ matches }) => getPageHead(matches, i18n.t('titles.saved')),
  component: SavedPage,
})
