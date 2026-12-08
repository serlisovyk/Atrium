import { createFileRoute } from '@tanstack/react-router'
import { loadProject } from '@features/projects'
import { NotFoundPage } from '@pages/not-found-page'
import { ProjectPage } from '@pages/project-page'

export const Route = createFileRoute('/_shell/workspaces/$slug/projects/$key')({
  loader: async ({ context, params }) => ({
    project: await loadProject(context.queryClient, params.slug, params.key),
  }),
  notFoundComponent: NotFoundPage,
  component: ProjectPage,
})
