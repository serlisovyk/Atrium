import {
  createMemoryHistory,
  createRootRoute,
  createRoute,
  createRouter,
  RouterProvider,
} from '@tanstack/react-router'
import { fireEvent, render, screen, waitFor } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { RouteError } from './route-error'

const SECRET = 'database password is hunter2'

const RETRY = 'Спробувати ще раз'

let failure: Error | null = null

function Page() {
  if (failure) throw failure

  return <h1>The page</h1>
}

async function renderFailingPage() {
  const rootRoute = createRootRoute({ component: Page })
  const router = createRouter({
    routeTree: rootRoute.addChildren([
      createRoute({ getParentRoute: () => rootRoute, path: '/' }),
    ]),
    history: createMemoryHistory({ initialEntries: ['/'] }),
    defaultErrorComponent: RouteError,
  })

  await router.load()

  return render(<RouterProvider router={router} />, { reactStrictMode: true })
}

describe('RouteError', () => {
  beforeEach(() => {
    failure = new Error(SECRET)
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  afterEach(() => {
    failure = null
  })

  test('replaces a page that throws with the Atrium screen, without the details', async () => {
    await renderFailingPage()

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Щось пішло не так' }),
    ).toBeVisible()
    expect(screen.queryByText(SECRET, { exact: false })).not.toBeInTheDocument()
    expect(screen.queryByText('Something went wrong!')).not.toBeInTheDocument()
  })

  test('writes the error to the console', async () => {
    await renderFailingPage()

    await screen.findByRole('heading', { level: 1, name: 'Щось пішло не так' })

    expect(console.error).toHaveBeenCalledWith(failure)
  })

  test('renders the page again on the retry button', async () => {
    await renderFailingPage()

    const retry = await screen.findByRole('button', { name: RETRY })

    failure = null
    fireEvent.click(retry)

    expect(await screen.findByRole('heading', { name: 'The page' })).toBeVisible()
    expect(screen.queryByRole('button', { name: RETRY })).toBeNull()
  })

  test('shows the screen again when the retry fails too', async () => {
    await renderFailingPage()

    fireEvent.click(await screen.findByRole('button', { name: RETRY }))

    await waitFor(() =>
      expect(screen.getByRole('button', { name: RETRY })).toBeVisible(),
    )
  })
})
