import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { isSprintsEnabled } from '@features/projects'
import { parseTaskListSearch, resolveProjectView } from '@features/task-list'
import { ProjectPage } from '@pages/project-page'

export const Route = createFileRoute(
  '/_shell/workspaces/$slug/projects/$key/_project',
)({
  validateSearch: parseTaskListSearch,
  head: ({ matches, match, params }) => {
    const { queryClient } = match.context

    const hasSprints = isSprintsEnabled(queryClient, params.slug, params.key)

    const viewKey = resolveProjectView(match.search.view, hasSprints)

    return getPageHead(matches, i18n.t(`titles.${viewKey}`), params.key)
  },
  component: ProjectPage,
})
