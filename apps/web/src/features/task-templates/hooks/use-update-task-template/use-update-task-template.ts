import { useKnownLabelIds } from '@features/labels'
import { useProject } from '@features/projects'
import { useWorkspace } from '@features/workspaces'
import { useUpdateTaskTemplateMutation } from '../../queries'
import type { TaskTemplateFormValues } from '../../types'
import { toTaskTemplateRequest } from '../../utils'

export function useUpdateTaskTemplate(templateId: string) {
  const { slug } = useWorkspace()

  const { key } = useProject()

  const { updateTemplate } = useUpdateTaskTemplateMutation(slug, key)

  const { keepKnown, refreshOnInvalid } = useKnownLabelIds(key)

  const update = async (values: TaskTemplateFormValues) => {
    const labelIds = keepKnown(values.labelIds)

    try {
      return await updateTemplate({
        templateId,
        request: toTaskTemplateRequest({ ...values, labelIds }),
      })
    } catch (error) {
      refreshOnInvalid(error)

      throw error
    }
  }

  return { update }
}
