import { ERROR_CODE } from '@atrium/shared'
import { parseApiError } from '@shared/api'
import { useKnownLabelIds } from '@features/labels'
import { useWorkspace } from '@features/workspaces'
import {
  useCreateTaskFromTemplateMutation,
  useTaskTemplatesQuery,
} from '../../queries'
import type { TemplateTaskFormValues } from '../../types'
import { toCreateTaskFromTemplateRequest } from '../../utils'

export function useCreateTaskFromTemplate(projectKey: string) {
  const { slug } = useWorkspace()

  const { createTask } = useCreateTaskFromTemplateMutation(slug, projectKey)

  const { refetch: refetchTemplates } = useTaskTemplatesQuery(slug, projectKey)

  const { keepKnown, refreshOnInvalid } = useKnownLabelIds(projectKey)

  const create = async (templateId: string, values: TemplateTaskFormValues) => {
    const labelIds = keepKnown(values.labelIds)

    try {
      return await createTask({
        templateId,
        request: toCreateTaskFromTemplateRequest({ ...values, labelIds }),
      })
    } catch (error) {
      const { code } = parseApiError(error)

      if (code === ERROR_CODE.NOT_FOUND) void refetchTemplates()

      refreshOnInvalid(error)

      throw error
    }
  }

  return { create }
}
