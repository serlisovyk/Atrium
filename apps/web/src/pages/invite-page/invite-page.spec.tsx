import { screen } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { INVITE_PREVIEW } from '@features/invites/testing'
import { errorResponse } from '@shared/testing/error-response'
import { renderWithRouter } from '@shared/testing/render-with-router'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { InvitePage } from './invite-page'

describe('InvitePage', () => {
  test('shows the invitation for a link that can be used', async () => {
    stubFetchHandler(() => Response.json(INVITE_PREVIEW))

    await renderWithRouter(<InvitePage token="a-token" />)

    expect(await screen.findByText(INVITE_PREVIEW.workspaceName)).toBeVisible()
    expect(
      screen.getByRole('heading', { level: 1, name: 'Запрошення до простору' }),
    ).toBeVisible()
  })

  test('shows the shared invalid-link page for a link that cannot be used', async () => {
    stubFetchHandler(() => errorResponse(404, 'NOT_FOUND'))

    await renderWithRouter(<InvitePage token="a-token" />)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Посилання недійсне' }),
    ).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.queryByRole('link', { name: 'Увійти' })).not.toBeInTheDocument()
  })
})
