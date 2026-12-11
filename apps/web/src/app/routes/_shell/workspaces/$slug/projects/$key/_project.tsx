import { createFileRoute } from '@tanstack/react-router'
import { parseTaskListSearch } from '@features/task-list'
import { ProjectPage } from '@pages/project-page'

export const Route = createFileRoute(
  '/_shell/workspaces/$slug/projects/$key/_project',
)({
  validateSearch: parseTaskListSearch,
  component: ProjectPage,
})
