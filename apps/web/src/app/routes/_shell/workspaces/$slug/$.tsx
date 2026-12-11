import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { NotFoundPage } from '@pages/not-found-page'

export const Route = createFileRoute('/_shell/workspaces/$slug/$')({
  head: ({ matches }) => getPageHead(matches, i18n.t('titles.notFound')),
  component: NotFoundPage,
})
