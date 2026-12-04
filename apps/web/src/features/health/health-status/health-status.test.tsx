import { screen } from '@testing-library/react'
import { describe, expect, test, vi } from 'vitest'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { stubFetch } from '@shared/testing/stub-fetch'
import { HealthStatus } from './health-status'

const HEALTHY_RESPONSE = { status: 'ok', timestamp: '2026-12-04T10:00:00.000Z' }

describe('HealthStatus', () => {
  test('shows checking while the request is pending', () => {
    vi.stubGlobal('fetch', vi.fn().mockReturnValue(new Promise(() => undefined)))

    renderWithProviders(<HealthStatus />)

    expect(screen.getByRole('status')).toHaveTextContent('API: checking…')
  })

  test('shows ok when the api answers', async () => {
    stubFetch(200, HEALTHY_RESPONSE)

    renderWithProviders(<HealthStatus />)

    expect(await screen.findByText('API: ok')).toBeInTheDocument()
  })

  test('shows unavailable when the request fails', async () => {
    vi.stubGlobal(
      'fetch',
      vi.fn().mockRejectedValue(new TypeError('Failed to fetch')),
    )

    renderWithProviders(<HealthStatus />)

    expect(await screen.findByText('API: unavailable')).toBeInTheDocument()
  })

  test('shows unavailable when the api answers 503', async () => {
    stubFetch(503, {
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Database is down' },
    })

    renderWithProviders(<HealthStatus />)

    expect(await screen.findByText('API: unavailable')).toBeInTheDocument()
  })

  test('shows unavailable when the payload does not match the schema', async () => {
    stubFetch(200, { status: 'fine' })

    renderWithProviders(<HealthStatus />)

    expect(await screen.findByText('API: unavailable')).toBeInTheDocument()
  })

  test('announces the result in the same status region', async () => {
    stubFetch(200, HEALTHY_RESPONSE)

    renderWithProviders(<HealthStatus />)
    const region = screen.getByRole('status')

    await screen.findByText('API: ok')

    expect(region).toHaveTextContent('API: ok')
  })
})
