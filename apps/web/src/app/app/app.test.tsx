import { render, screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { Providers } from '@app/providers'
import { App } from './app'

describe('App', () => {
  test('renders the routed overview inside the providers', async () => {
    render(<App />, { wrapper: Providers })

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
    ).toBeVisible()
  })
})
