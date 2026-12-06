import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type { LoginRequest, RegisterRequest } from '@atrium/shared'
import { applyAccountPreferences } from '@features/preferences'
import { API_QUERY_KEYS } from '@shared/config'
import { useAccessToken } from '@shared/session'
import { authService } from '../auth-service'
import { closeSession } from '../utils/close-session'
import { openSession } from '../utils/open-session'

async function fetchSession() {
  try {
    const { user } = await authService.refresh()

    applyAccountPreferences(user)

    return user
  } catch {
    return null
  }
}

export const sessionQueryOptions = queryOptions({
  queryKey: API_QUERY_KEYS.SESSION,
  queryFn: fetchSession,
  staleTime: Infinity,
  retry: false,
})

export function useSessionQuery() {
  const accessToken = useAccessToken()

  const { data: user = null, isPending } = useQuery(sessionQueryOptions)

  if (accessToken === null) return { user: null, isLoading: isPending }

  return { user, isLoading: isPending }
}

export function useLoginMutation() {
  const queryClient = useQueryClient()

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (request: LoginRequest) => authService.login(request),
    onSuccess: (authResponse) => openSession(queryClient, authResponse),
  })

  return { login: mutateAsync, isLoading: isPending }
}

export function useRegisterMutation() {
  const queryClient = useQueryClient()

  const { mutateAsync, isPending } = useMutation({
    mutationFn: (request: RegisterRequest) => authService.register(request),
    onSuccess: (authResponse) => openSession(queryClient, authResponse),
  })

  return { register: mutateAsync, isLoading: isPending }
}

export function useLogoutMutation() {
  const queryClient = useQueryClient()

  const { mutate, isPending, isError } = useMutation({
    mutationFn: () => authService.logout(),
    onSuccess: () => closeSession(queryClient),
  })

  return { logout: mutate, isLoading: isPending, isError }
}

export function useLogoutAllMutation() {
  const queryClient = useQueryClient()

  const { mutate, isPending, isError } = useMutation({
    mutationFn: () => authService.logoutAll(),
    onSuccess: () => closeSession(queryClient),
  })

  return { logoutAll: mutate, isLoading: isPending, isError }
}
