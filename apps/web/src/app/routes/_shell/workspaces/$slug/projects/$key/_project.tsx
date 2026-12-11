import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { parseTaskListSearch, PROJECT_VIEW } from '@features/task-list'
import { ProjectPage } from '@pages/project-page'

export const Route = createFileRoute(
  '/_shell/workspaces/$slug/projects/$key/_project',
)({
  validateSearch: parseTaskListSearch,
  head: ({ matches, match, params }) => {
    const viewKey = match.search.view === PROJECT_VIEW.LIST ? 'list' : 'board'

    return getPageHead(matches, i18n.t(`titles.${viewKey}`), params.key)
  },
  component: ProjectPage,
})
