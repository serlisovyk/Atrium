import type { QueryStatus } from '@tanstack/react-query'

export const HEALTH_STATUS_LABEL = {
  pending: 'API: checking…',
  success: 'API: ok',
  error: 'API: unavailable',
} as const satisfies Record<QueryStatus, string>
