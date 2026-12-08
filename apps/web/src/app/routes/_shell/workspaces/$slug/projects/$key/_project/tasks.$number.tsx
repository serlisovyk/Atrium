import { createFileRoute } from '@tanstack/react-router'
import { TaskPage } from '@pages/task-page'

export const Route = createFileRoute(
  '/_shell/workspaces/$slug/projects/$key/_project/tasks/$number',
)({
  component: TaskPage,
})
