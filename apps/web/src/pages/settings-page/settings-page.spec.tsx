import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { Workspace, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { stubWorkspaceSettingsApi } from '@shared/testing/stub-workspace-settings-api'
import { WORKSPACE } from '@shared/testing/workspace.fixture'

const WORKSPACE_PATH = '/api/v1/workspaces/ada-lab'

const NAME_LABEL = 'Назва'

const SLUG_LABEL = 'Адреса'

const CONFIRM_LABEL = 'Назва простору'

const DELETE_BUTTON = 'Видалити простір'

async function renderSettingsPage(
  role: WorkspaceRole = 'owner',
  otherWorkspaces?: readonly Workspace[],
) {
  const api = stubWorkspaceSettingsApi({
    workspace: { ...WORKSPACE, role },
    otherWorkspaces,
  })

  const result = await renderRoute('/w/ada-lab/settings')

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
      expect(screen.getByRole('button', { name: 'Простори' })).toHaveTextContent(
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
      expect(router.state.location.pathname).toBe('/w/ada-research/settings')
    })

    expect(await screen.findByLabelText(SLUG_LABEL)).toHaveValue('ada-research')
  })

  test('shows a taken address at its field and stays on the page', async () => {
    const api = stubWorkspaceSettingsApi({
      workspace: WORKSPACE,
      takenSlug: 'study-group',
    })

    const { router } = await renderRoute('/w/ada-lab/settings')

    await screen.findByLabelText(SLUG_LABEL)

    fillField(SLUG_LABEL, 'study-group')
    save()

    await waitFor(() => {
      expect(screen.getByLabelText(SLUG_LABEL)).toBeInvalid()
    })

    expect(screen.getByLabelText(SLUG_LABEL)).toHaveAccessibleDescription(
      'Ця адреса вже зайнята',
    )
    expect(screen.getByLabelText(NAME_LABEL)).toBeValid()
    expect(router.state.location.pathname).toBe('/w/ada-lab/settings')
    expect(getRequestsOfMethod(api.fetchMock, 'PATCH')).toHaveLength(1)
  })

  test('stops an invalid address at the field and sends nothing', async () => {
    const { fetchMock } = await renderSettingsPage()

    await screen.findByLabelText(SLUG_LABEL)

    fillField(SLUG_LABEL, 'Ada Lab')
    save()

    await waitFor(() => {
      expect(screen.getByLabelText(SLUG_LABEL)).toBeInvalid()
    })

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

      await waitFor(() => {
        expect(dialog.getByLabelText(CONFIRM_LABEL)).toBeInvalid()
      })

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
        expect(router.state.location.pathname).toBe('/w/study-group')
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

      await waitFor(() => {
        expect(dialog.getByLabelText(CONFIRM_LABEL)).toBeInvalid()
      })

      expect(router.state.location.pathname).toBe('/w/ada-lab/settings')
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
})
