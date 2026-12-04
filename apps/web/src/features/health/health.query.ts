import { useQuery } from '@tanstack/react-query'
import { fetchHealth } from './health-service'

const HEALTH_QUERY_KEY = ['health'] as const

export function useHealthQuery() {
  return useQuery({
    queryKey: HEALTH_QUERY_KEY,
    queryFn: fetchHealth,
    retry: false,
  })
}
