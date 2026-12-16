import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { ERROR_CODE } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { ROUTES } from '@shared/config'
import { useShowToast } from '@shared/toast'
import { useWorkspace } from '@features/workspaces'
import { useCreateSampleProjectMutation } from '../../queries'

export function useCreateSampleProject() {
  const { t } = useTranslation()

  const navigate = useNavigate()

  const showToast = useShowToast()

  const { slug } = useWorkspace()

  const { createSampleProject, isPending } = useCreateSampleProjectMutation(slug)

  const create = () => {
    createSampleProject(undefined, {
      onSuccess: ({ project }) => {
        void navigate({ to: ROUTES.PROJECT, params: { slug, key: project.key } })
      },
      onError: (error) => {
        const { code } = parseApiError(error)

        if (code === ERROR_CODE.SAMPLE_KEYS_EXHAUSTED) {
          showToast(t('projects.sample.exhausted'))

          return
        }

        showToast(t('projects.sample.failed'))
      },
    })
  }

  return { create, isPending }
}
