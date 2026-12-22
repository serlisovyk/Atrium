import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { Workspace, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { ADMIN_MEMBER, OWNER_MEMBER } from '@features/members/testing'
import { WORKSPACE, stubWorkspaceSettingsApi } from '@features/workspaces/testing'

const WORKSPACE_PATH = '/api/v1/workspaces/ada-lab'

const NAME_LABEL = 'Назва'

const SLUG_LABEL = 'Адреса'

const CONFIRM_LABEL = 'Назва простору'

const DELETE_BUTTON = 'Видалити простір'

const TRANSFER_BUTTON = 'Передати власність'

const CONFIRM_TRANSFER = 'Передати'

async function renderSettingsPage(
  role: WorkspaceRole = 'owner',
  otherWorkspaces?: readonly Workspace[],
) {
  const api = stubWorkspaceSettingsApi({
    workspace: { ...WORKSPACE, role },
    otherWorkspaces,
  })

  const result = await renderRoute('/workspaces/ada-lab/settings')

  return { ...api, ...result }
}

function getRequestsOfMethod(
  fetchMock: ReturnType<typeof stubWorkspaceSettingsApi>['fetchMock'],
  requestMethod: string,
) {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .filter(({ method }) => method === requestMethod)
}

function save() {
  fireEvent.click(screen.getByRole('button', { name: 'Зберегти' }))
}

describe('SettingsPage', () => {
  test('asks for the narrow content column', async () => {
    await renderSettingsPage()

    const title = await screen.findByRole('heading', { level: 1 })

    expect(title.closest('[data-content-width]')).toHaveAttribute(
      'data-content-width',
      'narrow',
    )
  })

  test.each(['owner', 'admin'] as const)(
    'shows a %s one heading and the form with the current name and address',
    async (role) => {
      await renderSettingsPage(role)

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Налаштування' }),
      ).toBeVisible()
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      expect(screen.getByLabelText(NAME_LABEL)).toHaveValue('Ada Lab')
      expect(screen.getByLabelText(SLUG_LABEL)).toHaveValue('ada-lab')
    },
  )

  test.each(['member', 'guest'] as const)(
    'shows a %s the not-found screen instead of the settings',
    async (role) => {
      await renderSettingsPage(role)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Сторінку не знайдено',
        }),
      ).toBeVisible()
      expect(screen.queryByLabelText(NAME_LABEL)).toBeNull()
      expect(screen.queryByRole('button', { name: 'Зберегти' })).toBeNull()
    },
  )

  test('saves the trimmed name and shows it in the switcher', async () => {
    const { fetchMock } = await renderSettingsPage()

    fillField(NAME_LABEL, '  Ada Research ')
    save()

    await waitFor(() => {
      expect(getRequestsOfMethod(fetchMock, 'PATCH')).toHaveLength(1)
    })

    const [request] = getRequestsOfMethod(fetchMock, 'PATCH')

    expect(new URL(request?.url ?? '').pathname).toBe(WORKSPACE_PATH)
    await expect(request?.json()).resolves.toEqual({
      name: 'Ada Research',
      slug: 'ada-lab',
    })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: /^Простори/ })).toHaveTextContent(
        'Ada Research',
      )
    })
  })

  test('opens the new address after the slug changed', async () => {
    const { router } = await renderSettingsPage()

    await screen.findByLabelText(SLUG_LABEL)

    fillField(SLUG_LABEL, 'ada-research')
    save()

    await waitFor(() => {
      expect(router.state.location.pathname).toBe(
        '/workspaces/ada-research/settings',
      )
    })

    expect(await screen.findByLabelText(SLUG_LABEL)).toHaveValue('ada-research')
  })

  test('shows a taken address at its field and stays on the page', async () => {
    const api = stubWorkspaceSettingsApi({
      workspace: WORKSPACE,
      takenSlug: 'study-group',
    })

    const { router } = await renderRoute('/workspaces/ada-lab/settings')

    await screen.findByLabelText(SLUG_LABEL)

    fillField(SLUG_LABEL, 'study-group')
    save()

    await waitFor(() => expect(screen.getByLabelText(SLUG_LABEL)).toBeInvalid())

    expect(screen.getByLabelText(SLUG_LABEL)).toHaveAccessibleDescription(
      'Ця адреса вже зайнята',
    )
    expect(screen.getByLabelText(NAME_LABEL)).toBeValid()
    expect(router.state.location.pathname).toBe('/workspaces/ada-lab/settings')
    expect(getRequestsOfMethod(api.fetchMock, 'PATCH')).toHaveLength(1)
  })

  test('stops an invalid address at the field and sends nothing', async () => {
    const { fetchMock } = await renderSettingsPage()

    await screen.findByLabelText(SLUG_LABEL)

    fillField(SLUG_LABEL, 'Ada Lab')
    save()

    await waitFor(() => expect(screen.getByLabelText(SLUG_LABEL)).toBeInvalid())

    expect(screen.getByLabelText(SLUG_LABEL)).toHaveAccessibleDescription(
      'Некоректне значення',
    )
    expect(getRequestsOfMethod(fetchMock, 'PATCH')).toHaveLength(0)
  })

  describe('deleting', () => {
    async function openDeleteDialog(otherWorkspaces?: readonly Workspace[]) {
      const result = await renderSettingsPage('owner', otherWorkspaces)

      fireEvent.click(await screen.findByRole('button', { name: DELETE_BUTTON }))

      return { ...result, dialog: within(await screen.findByRole('dialog')) }
    }

    test('offers the owner the button', async () => {
      await renderSettingsPage('owner')

      expect(
        await screen.findByRole('button', { name: DELETE_BUTTON }),
      ).toBeVisible()
    })

    test('hides the button from an admin', async () => {
      await renderSettingsPage('admin')

      await screen.findByLabelText(NAME_LABEL)

      expect(screen.queryByRole('button', { name: DELETE_BUTTON })).toBeNull()
    })

    test('asks to type the name and sends nothing on opening', async () => {
      const { dialog, fetchMock } = await openDeleteDialog()

      expect(
        dialog.getByRole('heading', { name: 'Видалити простір?' }),
      ).toBeVisible()
      expect(dialog.getByText(/Ada Lab/)).toBeVisible()
      expect(dialog.getByLabelText(CONFIRM_LABEL)).toHaveValue('')
      expect(getRequestsOfMethod(fetchMock, 'DELETE')).toHaveLength(0)
    })

    test('stops another name at the field and sends nothing', async () => {
      const { dialog, fetchMock } = await openDeleteDialog()

      fillField(CONFIRM_LABEL, 'Ada')
      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      await waitFor(() => expect(dialog.getByLabelText(CONFIRM_LABEL)).toBeInvalid())

      expect(dialog.getByLabelText(CONFIRM_LABEL)).toHaveAccessibleDescription(
        'Некоректне значення',
      )
      expect(getRequestsOfMethod(fetchMock, 'DELETE')).toHaveLength(0)
    })

    test('deletes with the right name and opens another workspace', async () => {
      const { dialog, fetchMock, router } = await openDeleteDialog()

      fillField(CONFIRM_LABEL, 'Ada Lab')
      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/workspaces/study-group')
      })

      const [request] = getRequestsOfMethod(fetchMock, 'DELETE')

      expect(new URL(request?.url ?? '').pathname).toBe(WORKSPACE_PATH)
      await expect(request?.json()).resolves.toEqual({ name: 'Ada Lab' })
    })

    test('opens the create screen when no workspace is left', async () => {
      const { dialog, router } = await openDeleteDialog([])

      fillField(CONFIRM_LABEL, 'Ada Lab')
      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Створіть простір' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/')
    })

    test('shows a name the server rejected at the field', async () => {
      const { dialog, fetchMock, router } = await openDeleteDialog()

      fetchMock.mockImplementationOnce(() =>
        Promise.resolve(
          errorResponse(400, 'VALIDATION_FAILED', { name: 'INVALID' }),
        ),
      )

      fillField(CONFIRM_LABEL, 'Ada Lab')
      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      await waitFor(() => expect(dialog.getByLabelText(CONFIRM_LABEL)).toBeInvalid())

      expect(router.state.location.pathname).toBe('/workspaces/ada-lab/settings')
    })

    test('clears the typed name when the dialog is closed and opened again', async () => {
      const { dialog, fetchMock } = await openDeleteDialog()

      fillField(CONFIRM_LABEL, 'Ada')
      fireEvent.click(dialog.getByRole('button', { name: 'Закрити' }))
      fireEvent.click(screen.getByRole('button', { name: DELETE_BUTTON }))

      expect(
        within(await screen.findByRole('dialog')).getByLabelText(CONFIRM_LABEL),
      ).toHaveValue('')
      expect(getRequestsOfMethod(fetchMock, 'DELETE')).toHaveLength(0)
    })
  })

  describe('transferring', () => {
    async function openTransferDialog(role: WorkspaceRole = 'owner') {
      const result = await renderSettingsPage(role)

      fireEvent.click(await screen.findByRole('button', { name: TRANSFER_BUTTON }))

      return { ...result, dialog: within(await screen.findByRole('dialog')) }
    }

    test('offers the owner the button', async () => {
      await renderSettingsPage('owner')

      expect(
        await screen.findByRole('button', { name: TRANSFER_BUTTON }),
      ).toBeVisible()
    })

    test('hides the button from an admin', async () => {
      await renderSettingsPage('admin')

      await screen.findByLabelText(NAME_LABEL)

      expect(screen.queryByRole('button', { name: TRANSFER_BUTTON })).toBeNull()
    })

    test('lists the other members as radios with nobody chosen and confirm disabled', async () => {
      const { dialog } = await openTransferDialog()

      expect(await dialog.findAllByRole('radio')).toHaveLength(4)
      expect(dialog.getByRole('radio', { name: /Grace/ })).not.toBeChecked()
      expect(dialog.queryByRole('radio', { name: /Ada/ })).toBeNull()
      expect(dialog.getByRole('button', { name: CONFIRM_TRANSFER })).toBeDisabled()
    })

    test('sends the chosen member and opens the members page with the new roles', async () => {
      const { dialog, fetchMock, router } = await openTransferDialog()

      fireEvent.click(await dialog.findByRole('radio', { name: /Grace/ }))

      expect(dialog.getByRole('button', { name: CONFIRM_TRANSFER })).toBeEnabled()

      fireEvent.click(dialog.getByRole('button', { name: CONFIRM_TRANSFER }))

      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/workspaces/ada-lab/members')
      })

      const [request] = getRequestsOfMethod(fetchMock, 'POST')

      expect(new URL(request?.url ?? '').pathname).toBe(`${WORKSPACE_PATH}/transfer`)
      await expect(request?.json()).resolves.toEqual({ userId: ADMIN_MEMBER.userId })
      expect(
        await screen.findByRole('button', { name: 'Вийти з простору' }),
      ).toBeVisible()
    })

    test('shows an alert in the dialog and stays when the transfer fails', async () => {
      const { dialog, fetchMock, router } = await openTransferDialog()

      fireEvent.click(await dialog.findByRole('radio', { name: /Grace/ }))

      fetchMock.mockImplementationOnce(() =>
        Promise.resolve(errorResponse(500, 'INTERNAL')),
      )
      fireEvent.click(dialog.getByRole('button', { name: CONFIRM_TRANSFER }))

      expect(await dialog.findByRole('alert')).toHaveTextContent(
        'Не вдалося виконати дію',
      )
      expect(router.state.location.pathname).toBe('/workspaces/ada-lab/settings')
    })

    test('says there is nobody to choose in a workspace of one', async () => {
      stubWorkspaceSettingsApi({ members: [OWNER_MEMBER] })

      await renderRoute('/workspaces/ada-lab/settings')

      fireEvent.click(await screen.findByRole('button', { name: TRANSFER_BUTTON }))

      const dialog = within(await screen.findByRole('dialog'))

      expect(await dialog.findByText('Немає кого обрати')).toBeVisible()
      expect(dialog.queryByRole('radio')).toBeNull()
    })

    test('shows an alert and a retry when the members do not load', async () => {
      const { fetchMock } = await renderSettingsPage('owner')

      fetchMock.mockImplementationOnce(() =>
        Promise.resolve(errorResponse(500, 'INTERNAL')),
      )

      fireEvent.click(await screen.findByRole('button', { name: TRANSFER_BUTTON }))

      const dialog = within(await screen.findByRole('dialog'))

      expect(await dialog.findByRole('alert')).toHaveTextContent(
        'Не вдалося завантажити учасників',
      )

      fireEvent.click(dialog.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(await dialog.findAllByRole('radio')).toHaveLength(4)
    })
  })
})
