import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import { createAppRouter } from '@app/router'
import { AuthProvider, openSession } from '@features/auth'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { API_QUERY_KEYS } from '@shared/config'
import { RealtimeConnection } from '@shared/realtime'
import { createTestQueryClient } from '@shared/testing/create-test-query-client'
import type { RenderRouteOptions } from '../types'

export async function renderRoute(
  path: string,
  { isSignedIn = true, isServerAdmin = false }: RenderRouteOptions = {},
) {
  const queryClient = createTestQueryClient()
  const router = createAppRouter(
    queryClient,
    createMemoryHistory({ initialEntries: [path] }),
  )

  if (isSignedIn) openSession(queryClient, AUTH_RESPONSE)

  if (isSignedIn && isServerAdmin !== null) {
    queryClient.setQueryData(API_QUERY_KEYS.ME, isServerAdmin)
  }

  await router.load()

  const result = render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RealtimeConnection />
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
    { reactStrictMode: true },
  )

  return { ...result, router, queryClient }
}
