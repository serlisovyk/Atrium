import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Providers } from '@app/providers'
import { stubFetch } from '@shared/testing/stub-fetch'
import { App } from './app'

const HEALTHY_RESPONSE = { status: 'ok', timestamp: '2026-12-04T10:00:00.000Z' }

describe('App', () => {
  test('shows the product name as the only top heading', () => {
    stubFetch(200, HEALTHY_RESPONSE)

    render(<App />, { wrapper: Providers })

    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByRole('heading', { level: 1, name: 'Atrium' })).toBeVisible()
  })

  test('shows the api status inside the providers of the app', async () => {
    stubFetch(200, HEALTHY_RESPONSE)

    render(<App />, { wrapper: Providers })

    expect(await screen.findByText('API: ok')).toBeInTheDocument()
  })

  test('shows an error state instead of a blank page when the api is down', async () => {
    stubFetch(503, {
      error: { code: 'SERVICE_UNAVAILABLE', message: 'Database is down' },
    })

    render(<App />, { wrapper: Providers })

    expect(await screen.findByText('API: unavailable')).toBeInTheDocument()
  })
})
