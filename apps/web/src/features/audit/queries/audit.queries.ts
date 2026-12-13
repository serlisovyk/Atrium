import { keepPreviousData, useQuery } from '@tanstack/react-query'
import type { AuditEventsResponse } from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import { auditService } from '../audit-service'
import { RECENT_AUDIT_EVENTS_COUNT } from '../constants'
import type { AuditListRequest } from '../types'

const RECENT_EVENTS_REQUEST: AuditListRequest = {
  page: 1,
  pageSize: RECENT_AUDIT_EVENTS_COUNT,
}

function countPages(data: AuditEventsResponse | undefined) {
  if (!data) return 0

  return Math.ceil(data.total / data.pageSize)
}

export function useWorkspaceAuditQuery(slug: string, request: AuditListRequest) {
  const { data, isPending, isError, isSuccess, isPlaceholderData, refetch } =
    useQuery({
      queryKey: API_QUERY_KEYS.workspaceAudit(slug, request),
      queryFn: () => auditService.listWorkspaceEvents(slug, request),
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
    queryKey: API_QUERY_KEYS.workspaceAudit(slug, RECENT_EVENTS_REQUEST),
    queryFn: () => {
      return auditService.listWorkspaceEvents(slug, RECENT_EVENTS_REQUEST)
    },
  })

  return { events: data?.events, isPending, isError, refetch }
}

export function useAccountAuditQuery(request: AuditListRequest) {
  const { data, isPending, isError, isSuccess, isPlaceholderData, refetch } =
    useQuery({
      queryKey: API_QUERY_KEYS.accountAudit(request),
      queryFn: () => auditService.listAccountEvents(request),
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
