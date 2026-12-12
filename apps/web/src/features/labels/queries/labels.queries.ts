import { useMutation, useQuery } from '@tanstack/react-query'
import type { CreateLabelRequest } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { labelsService } from '../labels-service'
import type { UpdateLabelVariables } from '../types'

export function useLabelsQuery(slug: string, key: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectLabels(slug, key),
    queryFn: () => labelsService.list(slug, key),
  })

  return { labels: data?.labels, isPending, isError, refetch }
}

export function useCreateLabelMutation(slug: string, key: string) {
  const { mutateAsync: createLabel, isPending } = useMutation({
    mutationFn: (request: CreateLabelRequest) => {
      return labelsService.create(slug, key, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectLabels(slug, key)] },
  })

  return { createLabel, isPending }
}

export function useDeleteLabelMutation(slug: string, key: string) {
  const {
    mutate: deleteLabel,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (labelId: string) => labelsService.remove(slug, key, labelId),
    meta: {
      invalidates: [
        API_QUERY_KEYS.projectLabels(slug, key),
        API_QUERY_KEYS.projectTasks(slug, key),
        API_QUERY_KEYS.projectTaskTemplates(slug, key),
      ],
    },
  })

  return { deleteLabel, isPending, isError }
}

export function useUpdateLabelMutation(slug: string, key: string) {
  const { mutateAsync: updateLabel, isPending } = useMutation({
    mutationFn: ({ labelId, request }: UpdateLabelVariables) => {
      return labelsService.update(slug, key, labelId, request)
    },
    meta: {
      invalidates: [
        API_QUERY_KEYS.projectLabels(slug, key),
        API_QUERY_KEYS.projectTasks(slug, key),
      ],
    },
  })

  return { updateLabel, isPending }
}
