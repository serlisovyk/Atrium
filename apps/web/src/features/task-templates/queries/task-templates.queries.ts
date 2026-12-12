import { useMutation } from '@tanstack/react-query'
import type { CreateTaskTemplateRequest } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { taskTemplatesService } from '../task-templates-service'
import type { UpdateTaskTemplateVariables } from '../types'

export function useCreateTaskTemplateMutation(slug: string, key: string) {
  const { mutateAsync: createTemplate } = useMutation({
    mutationFn: (request: CreateTaskTemplateRequest) => {
      return taskTemplatesService.create(slug, key, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTaskTemplates(slug, key)] },
  })

  return { createTemplate }
}

export function useUpdateTaskTemplateMutation(slug: string, key: string) {
  const { mutateAsync: updateTemplate } = useMutation({
    mutationFn: ({ templateId, request }: UpdateTaskTemplateVariables) => {
      return taskTemplatesService.update(slug, key, templateId, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTaskTemplates(slug, key)] },
  })

  return { updateTemplate }
}

export function useDeleteTaskTemplateMutation(slug: string, key: string) {
  const { mutate: deleteTemplate, isError } = useMutation({
    mutationFn: (templateId: string) => {
      return taskTemplatesService.remove(slug, key, templateId)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectTaskTemplates(slug, key)] },
  })

  return { deleteTemplate, isError }
}
