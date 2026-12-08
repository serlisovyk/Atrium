import { useNavigate } from '@tanstack/react-router'
import { ROUTES } from '@shared/config'
import { useWorkspace } from '@features/workspaces'
import { DEFAULT_STATUSES_VALUE } from '../../constants'
import { useCreateProjectMutation } from '../../queries'
import type { CreateProjectFormValues } from '../../types'

export function useCreateProject() {
  const navigate = useNavigate()

  const { slug } = useWorkspace()

  const { createProject } = useCreateProjectMutation(slug)

  const create = async ({
    copyStatusesFrom,
    ...values
  }: CreateProjectFormValues) => {
    const isDefaultSet = copyStatusesFrom === DEFAULT_STATUSES_VALUE
    const request = isDefaultSet ? values : { ...values, copyStatusesFrom }

    const { project } = await createProject(request)

    await navigate({ to: ROUTES.PROJECT, params: { slug, key: project.key } })
  }

  return { create }
}
