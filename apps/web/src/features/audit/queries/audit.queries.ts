import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { AuditEventsResponse } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { auditService } from '../audit-service'
import { RECENT_AUDIT_EVENTS_COUNT } from '../constants'

function countPages(data: AuditEventsResponse | undefined) {
  if (!data) return 0

  return Math.ceil(data.total / data.pageSize)
}

export function useWorkspaceAuditQuery(slug: string, page: number) {
  const { data, isPending, isError, isSuccess, isPlaceholderData, refetch } =
    useQuery({
      queryKey: API_QUERY_KEYS.workspaceAudit(slug, page),
      queryFn: () => auditService.listWorkspaceEvents(slug, page),
      placeholderData: keepPreviousData,
    })

  const pageCount = countPages(data)

  const isSettled = isSuccess && !isPlaceholderData

  return {
    events: data?.events,
    pageCount,
    isPending,
    isError,
    isSettled,
    refetch,
  }
}

export function useRecentAuditEventsQuery(slug: string) {
  const { data, isPending, isError, refetch } = useQuery({
    queryKey: API_QUERY_KEYS.workspaceAudit(slug, 1, RECENT_AUDIT_EVENTS_COUNT),
    queryFn: () => {
      return auditService.listWorkspaceEvents(slug, 1, RECENT_AUDIT_EVENTS_COUNT)
    },
  })

  return { events: data?.events, isPending, isError, refetch }
}

export function useAccountAuditQuery(page: number) {
  const { data, isPending, isError, isSuccess, isPlaceholderData, refetch } =
    useQuery({
      queryKey: API_QUERY_KEYS.accountAudit(page),
      queryFn: () => auditService.listAccountEvents(page),
      placeholderData: keepPreviousData,
    })

  const pageCount = countPages(data)

  const isSettled = isSuccess && !isPlaceholderData

  return {
    events: data?.events,
    pageCount,
    isPending,
    isError,
    isSettled,
    refetch,
  }
}
