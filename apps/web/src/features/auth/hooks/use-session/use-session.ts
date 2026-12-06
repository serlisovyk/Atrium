import { useQuery } from '@tanstack/react-query'
import { useAccessToken } from '@shared/session'
import { sessionQueryOptions } from '../../auth-query'

export function useSession() {
  const accessToken = useAccessToken()
  const { data: user = null, isPending } = useQuery(sessionQueryOptions)

  if (accessToken === null) return { user: null, isPending }

  return { user, isPending }
}
