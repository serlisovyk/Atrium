import { useMutation, useQuery } from '@tanstack/react-query'
import type { CreateSprintRequest } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { getTimeZone } from '@shared/utils/get-time-zone'
import { sprintsService } from '../sprints-service'
import type { CompleteSprintVariables, UpdateSprintVariables } from '../types'

export function useSprintsQuery(slug: string, key: string, isEnabled = true) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectSprints(slug, key),
    queryFn: () => sprintsService.list(slug, key),
    enabled: isEnabled,
  })

  return { sprints: data?.sprints, isPending, isError, refetch }
}

export function useVelocityQuery(slug: string, key: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectSprintVelocity(slug, key),
    queryFn: () => sprintsService.velocity(slug, key),
  })

  return { sprints: data?.sprints, isPending, isError, refetch }
}

export function useBurndownQuery(slug: string, key: string, sprintId: string) {
  const timeZone = getTimeZone()

  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.projectSprintBurndown(slug, key, sprintId, timeZone),
    queryFn: () => sprintsService.burndown(slug, key, sprintId, timeZone),
  })

  return { burndown: data?.burndown, isPending, isError, refetch }
}

export function useCreateSprintMutation(slug: string, key: string) {
  const { mutateAsync: createSprint, isPending } = useMutation({
    mutationFn: (request: CreateSprintRequest) => {
      return sprintsService.create(slug, key, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectSprints(slug, key)] },
  })

  return { createSprint, isPending }
}

export function useUpdateSprintMutation(slug: string, key: string) {
  const { mutateAsync: updateSprint, isPending } = useMutation({
    mutationFn: ({ sprintId, request }: UpdateSprintVariables) => {
      return sprintsService.update(slug, key, sprintId, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.projectSprints(slug, key)] },
  })

  return { updateSprint, isPending }
}

export function useStartSprintMutation(slug: string, key: string) {
  const { mutateAsync: startSprint, isPending } = useMutation({
    mutationFn: (sprintId: string) => sprintsService.start(slug, key, sprintId),
    meta: {
      invalidates: [
        API_QUERY_KEYS.projectSprints(slug, key),
        API_QUERY_KEYS.projectTasks(slug, key),
      ],
    },
  })

  return { startSprint, isPending }
}

export function useCompleteSprintMutation(slug: string, key: string) {
  const { mutateAsync: completeSprint, isPending } = useMutation({
    mutationFn: ({ sprintId, request }: CompleteSprintVariables) => {
      return sprintsService.complete(slug, key, sprintId, request)
    },
    meta: {
      invalidates: [
        API_QUERY_KEYS.projectSprints(slug, key),
        API_QUERY_KEYS.projectTasks(slug, key),
      ],
    },
  })

  return { completeSprint, isPending }
}

export function useDeleteSprintMutation(slug: string, key: string) {
  const {
    mutate: deleteSprint,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (sprintId: string) => sprintsService.remove(slug, key, sprintId),
    meta: {
      invalidates: [
        API_QUERY_KEYS.projectSprints(slug, key),
        API_QUERY_KEYS.projectTasks(slug, key),
      ],
    },
  })

  return { deleteSprint, isPending, isError }
}
