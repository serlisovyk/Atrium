import { QueryClient } from '@tanstack/react-query'
import { createMemoryHistory, RouterProvider } from '@tanstack/react-router'
import { render } from '@testing-library/react'
import { Providers } from '@app/providers'
import { createAppRouter } from '@app/router'
import { openSession } from '@features/auth'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import type { RenderRouteOptions } from '../types'

export async function renderRoute(
  path: string,
  { isSignedIn = true }: RenderRouteOptions = {},
) {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  })
  const router = createAppRouter(
    queryClient,
    createMemoryHistory({ initialEntries: [path] }),
  )

  if (isSignedIn) openSession(queryClient, AUTH_RESPONSE)

  await router.load()

  const result = render(
    <Providers queryClient={queryClient}>
      <RouterProvider router={router} />
    </Providers>,
  )

  return { ...result, router, queryClient }
}
