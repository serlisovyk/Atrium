import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'
import { useCreateProjectMutation } from '../../queries'
import type { CreateProjectFormValues } from '../../types'

export function useCreateProject() {
  const navigate = useNavigate()

  const { slug } = useWorkspace()

  const { createProject } = useCreateProjectMutation(slug)

  const create = async (values: CreateProjectFormValues) => {
    const { project } = await createProject(values)

    await navigate({ to: ROUTES.PROJECT, params: { slug, key: project.key } })
  }

  return { create }
}
