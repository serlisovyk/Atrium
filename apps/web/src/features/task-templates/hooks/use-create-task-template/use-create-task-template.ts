import { useKnownLabelIds } from '@features/labels'
import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useCreateTaskTemplateMutation } from '../../queries'
import type { TaskTemplateFormValues } from '../../types'
import { toTaskTemplateRequest } from '../../utils'

export function useCreateTaskTemplate() {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { createTemplate } = useCreateTaskTemplateMutation(slug, key)

  const { keepKnown, refreshOnInvalid } = useKnownLabelIds(key)

  const create = async (values: TaskTemplateFormValues) => {
    const labelIds = keepKnown(values.labelIds)

    try {
      return await createTemplate(toTaskTemplateRequest({ ...values, labelIds }))
    } catch (error) {
      refreshOnInvalid(error)

      throw error
    }
  }

  return { create }
}
