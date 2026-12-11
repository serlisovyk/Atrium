import { createFileRoute } from '@tanstack/react-router'
import { getPageHead } from '@app/utils/get-page-head'
import { getTaskTitle, loadTasks } from '@features/tasks'
import { TaskPage } from '@pages/task-page'

export const Route = createFileRoute(
  '/_shell/workspaces/$slug/projects/$key/_project/tasks/$number',
)({
  loader: ({ context, params }) =>
    loadTasks(context.queryClient, params.slug, params.key),
  head: ({ matches, match, params }) => {
    const { queryClient } = match.context

    return getPageHead(
      matches,
      getTaskTitle(queryClient, params.slug, params.key, params.number),
    )
  },
  component: TaskPage,
})
