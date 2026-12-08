import { createFileRoute } from '@tanstack/react-router'
import { ProjectPage } from '@pages/project-page'

export const Route = createFileRoute(
  '/_shell/workspaces/$slug/projects/$key/_project',
)({
  component: ProjectPage,
})
