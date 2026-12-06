import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, render, screen } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { useAuthStore } from '@shared/session'
import { AUTH_RESPONSE } from '@shared/testing/auth-response.fixture'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { useSessionQuery } from '../../queries'
import { AuthProvider } from './auth-provider'

function Probe() {
  const { user, isLoading } = useSessionQuery()
  const label = isLoading ? 'pending' : (user?.name ?? 'anonymous')

  return <p>{label}</p>
}

function renderProvider() {
  const queryClient = new QueryClient()
  const view = render(
    <QueryClientProvider client={queryClient}>
      <AuthProvider>
        <Probe />
      </AuthProvider>
    </QueryClientProvider>,
  )

  return { ...view, queryClient }
}

afterEach(() => useAuthStore.getState().clear())

describe('AuthProvider', () => {
  test('restores the session once on mount', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    renderProvider()

    expect(await screen.findByText('Ada')).toBeInTheDocument()
    expect(countRequests(fetchMock, '/api/v1/auth/refresh')).toBe(1)
    expect(useAuthStore.getState().accessToken).toBe('fresh-token')
  })

  test('starts anonymous when the refresh fails', async () => {
    stubFetchHandler(() => Response.json({}, { status: 401 }))

    renderProvider()

    expect(await screen.findByText('anonymous')).toBeInTheDocument()
  })

  test('shows an anonymous session once the access token is cleared', async () => {
    stubFetchHandler(() => Response.json(AUTH_RESPONSE))

    renderProvider()

    await screen.findByText('Ada')
    act(() => useAuthStore.getState().clear())

    expect(await screen.findByText('anonymous')).toBeInTheDocument()
  })
})
