import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, describe, expect, test } from 'vitest'
import { renderWithProviders } from '@shared/testing/render-with-providers'
import { useToastStore } from '@shared/toast'
import { ACCESS_TOKEN_FIXTURE, stubAccessTokensApi } from '../../testing'
import { AccessTokensScreen } from '../access-tokens-screen'

const REVOKE_BUTTON = 'Відкликати токен Claude Desktop'

afterEach(() => {
  useToastStore.getState().close()
})

async function renderAndAsk() {
  const api = stubAccessTokensApi([ACCESS_TOKEN_FIXTURE])

  renderWithProviders(<AccessTokensScreen />)

  fireEvent.click(await screen.findByRole('button', { name: REVOKE_BUTTON }))

  return { ...api, dialog: within(await screen.findByRole('dialog')) }
}

function getDeletes(requests: readonly string[]) {
  return requests.filter((request) => request.startsWith('DELETE'))
}

describe('RevokeAccessTokenControl', () => {
  test('asks for a confirmation that names the token and sends nothing yet', async () => {
    const { dialog, requests } = await renderAndAsk()

    expect(dialog.getByText('Відкликати токен?')).toBeVisible()
    expect(dialog.getByText(/«Claude Desktop»/)).toBeVisible()
    expect(dialog.getByRole('button', { name: 'Скасувати' })).toHaveFocus()
    expect(getDeletes(requests)).toEqual([])
  })

  test('keeps the token when the confirmation is cancelled', async () => {
    const { dialog, requests } = await renderAndAsk()

    fireEvent.click(dialog.getByRole('button', { name: 'Скасувати' }))

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

    expect(getDeletes(requests)).toEqual([])
    expect(screen.getByRole('listitem')).toHaveAttribute('data-status', 'active')
  })

  test('revokes the token and shows it revoked once the list is read again', async () => {
    const { dialog, requests } = await renderAndAsk()

    fireEvent.click(dialog.getByRole('button', { name: 'Відкликати' }))

    await waitFor(() => {
      expect(screen.getByRole('listitem')).toHaveAttribute('data-status', 'revoked')
    })

    expect(getDeletes(requests)).toEqual([
      `DELETE /api/v1/account/access-tokens/${ACCESS_TOKEN_FIXTURE.id}`,
    ])
    expect(screen.getByText('Відкликано')).toBeVisible()
    expect(screen.queryByRole('button', { name: REVOKE_BUTTON })).toBeNull()
  })

  test('shows a toast and keeps the token active when the request fails', async () => {
    const { dialog, failRevoke } = await renderAndAsk()

    failRevoke(true)

    fireEvent.click(dialog.getByRole('button', { name: 'Відкликати' }))

    await waitFor(() => {
      expect(useToastStore.getState().message).toBe('Не вдалося відкликати токен')
    })

    expect(screen.getByRole('listitem')).toHaveAttribute('data-status', 'active')
  })
})
