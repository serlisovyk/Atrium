import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { App } from './app'
import { Providers } from './providers'

describe('App', () => {
  test('guards the first load with the client of the provider', async () => {
    stubFetchHandler(() => Response.json({}, { status: 401 }))

    render(
      <Providers>
        <App />
      </Providers>,
    )

    expect(await screen.findByRole('button', { name: 'Увійти' })).toBeVisible()
    expect(window.location.pathname).toBe('/login')
  })
})
