import { QueryClientProvider } from '@tanstack/react-query'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import { createAppRouter } from '@app/router'
import { AuthProvider, openSession } from '@features/auth'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { createTestQueryClient } from '@shared/testing/create-test-query-client'
import type { RenderRouteOptions } from '../types'

export async function renderRoute(
  path: string,
  { isSignedIn = true }: RenderRouteOptions = {},
) {
  const queryClient = createTestQueryClient()
  const router = createAppRouter(
    queryClient,
    createMemoryHistory({ initialEntries: [path] }),
  )

  if (isSignedIn) openSession(queryClient, AUTH_RESPONSE)

  await router.load()

  const result = render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <RouterProvider router={router} />
      </AuthProvider>
    </QueryClientProvider>,
  )

  return { ...result, router, queryClient }
}
