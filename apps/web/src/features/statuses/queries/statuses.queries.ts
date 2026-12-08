import { useMutation } from '@tanstack/react-query'
import type { CreateStatusRequest } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { statusesService } from '../statuses-service'
import type {
  DeleteStatusVariables,
  MoveStatusVariables,
  UpdateStatusVariables,
} from '../types'

export function useCreateStatusMutation(slug: string, key: string) {
  const { mutateAsync: createStatus, isPending } = useMutation({
    mutationFn: (request: CreateStatusRequest) => {
      return statusesService.create(slug, key, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectStatuses(slug, key)] },
  })

  return { createStatus, isPending }
}

export function useUpdateStatusMutation(slug: string, key: string) {
  const { mutateAsync: updateStatus, isPending } = useMutation({
    mutationFn: ({ statusId, request }: UpdateStatusVariables) => {
      return statusesService.update(slug, key, statusId, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectStatuses(slug, key)] },
  })

  return { updateStatus, isPending }
}

export function useDeleteStatusMutation(slug: string, key: string) {
  const { mutateAsync: deleteStatus, isPending } = useMutation({
    mutationFn: ({ statusId, moveTo }: DeleteStatusVariables) => {
      return statusesService.remove(slug, key, statusId, moveTo)
    },
    meta: {
      invalidates: [
        API_QUERY_KEYS.projectStatuses(slug, key),
        API_QUERY_KEYS.projectTasks(slug, key),
      ],
    },
  })

  return { deleteStatus, isPending }
}

export function useMoveStatusMutation(slug: string, key: string) {
  const {
    mutate: moveStatus,
    isPending,
    isError,
  } = useMutation({
    mutationFn: ({ statusId, request }: MoveStatusVariables) => {
      return statusesService.move(slug, key, statusId, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectStatuses(slug, key)] },
  })

  return { moveStatus, isPending, isError }
}
