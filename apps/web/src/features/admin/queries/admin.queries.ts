import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { API_QUERY_KEYS } from '@shared/config'
import { adminService } from '../admin-service'
import { JOB_POLL_INTERVAL_MS } from '../constants'
import type { AdminUsersParams, BanUserVariables, JobRuns } from '../types'
import { getJobRunState } from '../utils'

export function useAdminUsersQuery(params: AdminUsersParams) {
  const { searchTerm, page } = params

  const { data, isPending, isError, isSuccess, isPlaceholderData, refetch } =
    useQuery({
      queryKey: API_QUERY_KEYS.adminUsers(searchTerm, page),
      queryFn: () => adminService.listUsers(params),
      placeholderData: keepPreviousData,
    })

  const isSettled = isSuccess && !isPlaceholderData

  return {
    users: data?.users,
    total: data?.total,
    pageSize: data?.pageSize,
    isPending,
    isError,
    isSettled,
    refetch,
  }
}

export function useAdminJobsQuery(runs: JobRuns) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.ADMIN_JOBS,
    queryFn: () => adminService.listJobs(),
    refetchInterval: ({ state }) => {
      const isWatching = state.data?.jobs.some((job) => {
        return getJobRunState(job, runs) === 'running'
      })

      return isWatching ? JOB_POLL_INTERVAL_MS : false
    },
  })

  return { jobs: data?.jobs, isPending, isError, refetch }
}

export function useRunJobMutation() {
  const {
    mutate: runJob,
    isPending,
    isError,
    error,
  } = useMutation({
    mutationFn: (name: string) => adminService.runJob(name),
  })

  return { runJob, isPending, isError, error }
}

export function useBanUserMutation() {
  const { mutateAsync: banUser, isPending } = useMutation({
    mutationFn: ({ userId, request }: BanUserVariables) => {
      return adminService.banUser(userId, request)
    },
    meta: { invalidates: [API_QUERY_KEYS.ADMIN_USERS] },
  })

  return { banUser, isPending }
}

export function useUnbanUserMutation() {
  const {
    mutate: unbanUser,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (userId: string) => adminService.unbanUser(userId),
    meta: { invalidates: [API_QUERY_KEYS.ADMIN_USERS] },
  })

  return { unbanUser, isPending, isError }
}

export function useResetLinkMutation() {
  const {
    mutate: createResetLink,
    data: resetLink,
    reset: clearResetLink,
    isPending,
    isError,
  } = useMutation({
    mutationFn: (userId: string) => adminService.createResetLink(userId),
  })

  return { createResetLink, resetLink, clearResetLink, isPending, isError }
}
