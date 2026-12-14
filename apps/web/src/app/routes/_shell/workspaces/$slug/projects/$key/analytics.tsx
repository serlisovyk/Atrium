import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { parseAnalyticsSearch } from '@features/analytics'
import { ProjectAnalyticsPage } from '@pages/project-analytics-page'

export const Route = createFileRoute(
  '/_shell/workspaces/$slug/projects/$key/analytics',
)({
  validateSearch: parseAnalyticsSearch,
  head: ({ matches, params }) => {
    return getPageHead(matches, i18n.t('titles.analytics'), params.key)
  },
  component: ProjectAnalyticsPage,
})
