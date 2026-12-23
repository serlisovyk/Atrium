import {
  queryOptions,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import type {
  DeleteAccountRequest,
  LoginRequest,
  RegisterRequest,
} from '@atrium/shared'
import { applyAccountPreferences } from '@features/preferences'
import { API_QUERY_KEYS } from '@shared/config'
import { pauseConnection, resumeConnection } from '@shared/realtime'
import { useAccessToken, useAuthStore } from '@shared/session'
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
})

export function useSessionQuery() {
  const accessToken = useAccessToken()

  const { data: user = null, isPending } = useQuery(sessionQueryOptions)

  if (accessToken === null) return { user: null, isPending }

  return { user, isPending }
}

export const serverAdminQueryOptions = queryOptions({
  queryKey: API_QUERY_KEYS.ME,
  queryFn: async () => {
    const { isServerAdmin } = await authService.me()

    return isServerAdmin
  },
  staleTime: Infinity,
})

export function useServerAdminQuery() {
  const accessToken = useAccessToken()

  const { data: isServerAdmin = false, isPending } = useQuery({
    ...serverAdminQueryOptions,
    enabled: accessToken !== null,
  })

  return { isServerAdmin, isPending }
}

export function useLoginMutation() {
  const queryClient = useQueryClient()

  const { mutateAsync: login, isPending } = useMutation({
    mutationFn: (request: LoginRequest) => authService.login(request),
    onSuccess: (authResponse) => openSession(queryClient, authResponse),
  })

  return { login, isPending }
}

export function useRegisterMutation() {
  const queryClient = useQueryClient()

  const { mutateAsync: register, isPending } = useMutation({
    mutationFn: (request: RegisterRequest) => authService.register(request),
    onSuccess: (authResponse) => openSession(queryClient, authResponse),
  })

  return { register, isPending }
}

export function useLogoutMutation(leavePage?: () => Promise<void>) {
  const queryClient = useQueryClient()

  const {
    mutate: logout,
    isPending,
    isError,
  } = useMutation({
    mutationFn: async () => {
      await authService.logout()

      if (!leavePage) return

      useAuthStore.getState().clear()

      await leavePage()
    },
    onSuccess: () => closeSession(queryClient),
  })

  return { logout, isPending, isError }
}

export function useLogoutAllMutation() {
  const queryClient = useQueryClient()

  const {
    mutate: logoutAll,
    isPending,
    isError,
  } = useMutation({
    mutationFn: () => authService.logoutAll(),
    onSuccess: () => closeSession(queryClient),
  })

  return { logoutAll, isPending, isError }
}

export function useDeleteAccountMutation(leavePage: () => Promise<void>) {
  const queryClient = useQueryClient()

  const { mutateAsync: deleteAccount, error } = useMutation({
    mutationFn: async (request: DeleteAccountRequest) => {
      pauseConnection()

      await authService.deleteAccount(request)

      useAuthStore.getState().clear()

      await leavePage()
    },
    onError: resumeConnection,
    onSuccess: () => closeSession(queryClient),
  })

  return { deleteAccount, error }
}
