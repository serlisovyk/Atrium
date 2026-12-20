import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { INVITE_PREVIEW, INVITE_TOKEN, stubInviteLinkApi } from '../../testing'

const SIGNED_OUT = { isSignedIn: false }

const INVITE_PATH = `/invite/${INVITE_TOKEN}`

const PREVIEW_PATH = `/api/v1/invites/${INVITE_TOKEN}`

const ACCEPT_PATH = `${PREVIEW_PATH}/accept`

const JOIN_NAME = 'Приєднатися'

const INVALID_NAME = 'Посилання недійсне'

function findJoinButton() {
  return screen.findByRole('button', { name: JOIN_NAME })
}

function submitRegister() {
  fillField("Ім'я", 'Ada')
  fillField('Електронна пошта', 'ada@example.com')
  fillField('Пароль', 'correct horse')
  fireEvent.click(screen.getByRole('button', { name: 'Зареєструватися' }))
}

function submitLogin() {
  fillField('Електронна пошта', 'ada@example.com')
  fillField('Пароль', 'correct horse')
  fireEvent.click(screen.getByRole('button', { name: 'Увійти' }))
}

describe('InviteScreen', () => {
  describe('a signed-in visitor', () => {
    test('joins with one click and lands in the workspace', async () => {
      const fetchMock = stubInviteLinkApi()

      const { router } = await renderRoute(INVITE_PATH)

      fireEvent.click(await findJoinButton())

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/workspaces/ada-lab')
      expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(1)
      expect(router.history.length).toBe(1)
    })

    test('sees the workspace and the role of the link, and no link to sign in', async () => {
      stubInviteLinkApi()

      await renderRoute(INVITE_PATH)

      await findJoinButton()

      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      expect(screen.getByText(INVITE_PREVIEW.workspaceName)).toBeVisible()
      expect(screen.getByText('Ваша роль: Учасник')).toBeVisible()
      expect(screen.queryByRole('link', { name: 'Увійти' })).not.toBeInTheDocument()
    })

    test('does not join without the click', async () => {
      const fetchMock = stubInviteLinkApi()

      await renderRoute(INVITE_PATH)

      await findJoinButton()

      expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(0)
    })

    test('disables the button for a double click and sends one request', async () => {
      const fetchMock = stubFetchHandler((request) => {
        const { pathname } = new URL(request.url)

        if (pathname === ACCEPT_PATH) return new Promise<Response>(() => undefined)

        return Response.json(INVITE_PREVIEW)
      })

      await renderRoute(INVITE_PATH)

      const button = await findJoinButton()

      fireEvent.click(button)

      await waitFor(() => expect(button).toBeDisabled())

      fireEvent.click(button)

      expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(1)
    })

    test('shows the invalid-link page when the link died before the click', async () => {
      stubInviteLinkApi({ acceptFailure: 'dead' })

      await renderRoute(INVITE_PATH)

      fireEvent.click(await findJoinButton())

      expect(
        await screen.findByRole('heading', { level: 1, name: INVALID_NAME }),
      ).toBeVisible()
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    })

    test('keeps the card and says it failed when joining fails', async () => {
      stubInviteLinkApi({ acceptFailure: 'broken' })

      await renderRoute(INVITE_PATH)

      fireEvent.click(await findJoinButton())

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Не вдалося приєднатися. Спробуйте ще раз',
      )
      expect(screen.getByRole('button', { name: JOIN_NAME })).toBeEnabled()
    })

    test('says the workspace is full and keeps the button when it has the most members', async () => {
      stubInviteLinkApi({ acceptFailure: 'full' })

      await renderRoute(INVITE_PATH)

      fireEvent.click(await findJoinButton())

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'У просторі вже максимум учасників',
      )
      expect(screen.getByRole('button', { name: JOIN_NAME })).toBeEnabled()
    })

    test('shows the invalid-link page for a link that cannot be used', async () => {
      const fetchMock = stubInviteLinkApi({ isLinkActive: false })

      const { router } = await renderRoute(INVITE_PATH)

      expect(
        await screen.findByRole('heading', { level: 1, name: INVALID_NAME }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe(INVITE_PATH)
      expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(0)
    })

    test('says the check failed and asks again on retry', async () => {
      let isFailing = true

      stubFetchHandler(() => {
        if (isFailing) return errorResponse(500, 'INTERNAL')

        return Response.json(INVITE_PREVIEW)
      })

      await renderRoute(INVITE_PATH)

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Не вдалося перевірити посилання',
      )

      isFailing = false

      fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(await findJoinButton()).toBeVisible()
    })
  })

  describe('a member of the workspace', () => {
    test.each([
      ['spent', false],
      ['still active', true],
    ])(
      'goes straight to the workspace when the link is %s, with no card',
      async (_label, isLinkActive) => {
        const fetchMock = stubInviteLinkApi({ isLinkActive, isMember: true })

        const { router } = await renderRoute(INVITE_PATH)

        expect(
          await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
        ).toBeVisible()
        expect(router.state.location.pathname).toBe('/workspaces/ada-lab')
        expect(screen.queryByRole('button', { name: JOIN_NAME })).toBeNull()
        expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(0)
      },
    )
  })

  describe('a guest', () => {
    test('is offered to register or log in, both returning to the link', async () => {
      stubInviteLinkApi()

      await renderRoute(INVITE_PATH, SIGNED_OUT)

      const redirect = encodeURIComponent(INVITE_PATH)

      expect(
        await screen.findByRole('link', { name: 'Зареєструватися' }),
      ).toHaveAttribute('href', `/register?redirect=${redirect}`)
      expect(screen.getByRole('link', { name: 'Увійти' })).toHaveAttribute(
        'href',
        `/login?redirect=${redirect}`,
      )
      expect(screen.getByText(INVITE_PREVIEW.workspaceName)).toBeVisible()
      expect(screen.queryByRole('button', { name: JOIN_NAME })).toBeNull()
    })

    test('registers by the link and lands in the workspace with one click', async () => {
      const fetchMock = stubInviteLinkApi()

      const { router } = await renderRoute(INVITE_PATH, SIGNED_OUT)

      fireEvent.click(await screen.findByRole('link', { name: 'Зареєструватися' }))

      await screen.findByLabelText("Ім'я")

      submitRegister()

      fireEvent.click(await findJoinButton())

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/workspaces/ada-lab')
      expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(1)
      expect(screen.queryByText('Створіть простір')).not.toBeInTheDocument()
    })

    test('logs in by the link and returns to the card', async () => {
      stubInviteLinkApi()

      const { router } = await renderRoute(INVITE_PATH, SIGNED_OUT)

      fireEvent.click(await screen.findByRole('link', { name: 'Увійти' }))

      await screen.findByLabelText('Електронна пошта')

      submitLogin()

      expect(await findJoinButton()).toBeVisible()
      expect(router.state.location.pathname).toBe(INVITE_PATH)
    })

    test('shows the invalid-link page and sends no accept for a link that cannot be used', async () => {
      const fetchMock = stubInviteLinkApi({ isLinkActive: false })

      await renderRoute(INVITE_PATH, SIGNED_OUT)

      expect(
        await screen.findByRole('heading', { level: 1, name: INVALID_NAME }),
      ).toBeVisible()
      expect(countRequests(fetchMock, ACCEPT_PATH)).toBe(0)
    })
  })
})
