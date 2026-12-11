import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { i18n } from '@shared/i18n'
import { getWorkspaceName } from '@features/workspaces'
import { MyTasksPage } from '@pages/my-tasks-page'

export const Route = createFileRoute('/_shell/workspaces/$slug/my-tasks')({
  head: ({ matches, match, params }) =>
    getPageHead(
      matches,
      i18n.t('titles.myTasks'),
      getWorkspaceName(match.context.queryClient, params.slug),
    ),
  component: MyTasksPage,
})
