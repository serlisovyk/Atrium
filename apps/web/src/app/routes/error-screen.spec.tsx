import { fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test, vi } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { WORKSPACE, answerWorkspaces } from '@features/workspaces/testing'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'

const WORKSPACE_PATH = '/workspaces/ada-lab'

const SERVER_PATH = '/api/v1/workspaces/ada-lab'

function stubWorkspace(isFailing: () => boolean) {
  return stubFetchHandler((request) => {
    if (new URL(request.url).pathname === SERVER_PATH && isFailing()) {
      return errorResponse(500, 'INTERNAL')
    }

    return (
      answerWorkspaces(request, [WORKSPACE]) ?? Response.json({}, { status: 401 })
    )
  })
}

describe('the error screen', () => {
  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined)
  })

  test('replaces a page whose load failed, inside the shell, with the tab title', async () => {
    stubWorkspace(() => true)

    await renderRoute(WORKSPACE_PATH)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Щось пішло не так' }),
    ).toBeVisible()
    expect(screen.getByRole('banner')).toBeVisible()
    expect(screen.queryByText('Something went wrong!')).not.toBeInTheDocument()
    await waitFor(() => expect(document.title).toBe('Щось пішло не так · Atrium'))
  })

  test('opens the page after a retry once the API answers', async () => {
    let isFailing = true

    stubWorkspace(() => isFailing)
    await renderRoute(WORKSPACE_PATH)

    const retry = await screen.findByRole('button', { name: 'Спробувати ще раз' })

    isFailing = false
    fireEvent.click(retry)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
    ).toBeVisible()
  })

  test('leads home from «На головну»', async () => {
    stubWorkspace(() => true)

    const { router } = await renderRoute(WORKSPACE_PATH)

    fireEvent.click(await screen.findByRole('link', { name: 'На головну' }))

    await waitFor(() =>
      expect(router.state.location.pathname).not.toBe(WORKSPACE_PATH),
    )
  })
})
