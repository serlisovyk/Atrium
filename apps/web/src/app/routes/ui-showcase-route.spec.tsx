import { screen } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { renderRoute } from '@app/testing/render-route'

const PATH = '/dev/ui'

const LOADING_TIMEOUT = 10_000

describe('the showcase route', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  test('shows the showcase to a guest in a dev build', async () => {
    await renderRoute(PATH, { isSignedIn: false })

    expect(
      await screen.findByRole(
        'heading',
        { level: 1, name: 'UI showcase' },
        { timeout: LOADING_TIMEOUT },
      ),
    ).toBeVisible()
  })

  test('is a not-found page in a production build', async () => {
    vi.stubEnv('DEV', false)

    await renderRoute(PATH, { isSignedIn: false })

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Сторінку не знайдено',
      }),
    ).toBeVisible()
    expect(screen.queryByText('UI showcase')).not.toBeInTheDocument()
  })
})
