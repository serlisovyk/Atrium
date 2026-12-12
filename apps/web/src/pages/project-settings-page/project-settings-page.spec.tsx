import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { errorResponse } from '@shared/testing/error-response'
import { fillField } from '@shared/testing/fill-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECT_PATH = '/api/v1/workspaces/ada-lab/projects/WEB'

const SETTINGS_URL = '/workspaces/ada-lab/projects/WEB/settings'

const NAME_LABEL = 'Назва'

const DESCRIPTION_LABEL = 'Опис'

const CONFIRM_LABEL = 'Ключ проєкту'

const ARCHIVE_BUTTON = 'Архівувати проєкт'

const RESTORE_BUTTON = 'Відновити проєкт'

const DELETE_BUTTON = 'Видалити проєкт'

const SPRINTS_ON_BUTTON = 'Увімкнути спринти'

const SPRINTS_OFF_BUTTON = 'Вимкнути спринти'

async function renderSettings(role: WorkspaceRole = 'owner', url = SETTINGS_URL) {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT])

  const result = await renderRoute(url)

  return { ...api, ...result }
}

function getRequestsOfMethod(
  fetchMock: ReturnType<typeof stubTasksApi>['fetchMock'],
  requestMethod: string,
) {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .filter(({ method }) => method === requestMethod)
}

function save() {
  fireEvent.click(screen.getByRole('button', { name: 'Зберегти' }))
}

describe('ProjectSettingsPage', () => {
  beforeEach(() => stubMatchMedia(true))

  test('asks for the narrow content column', async () => {
    await renderSettings()

    const title = await screen.findByRole('heading', { level: 1 })

    expect(title.closest('[data-content-width]')).toHaveAttribute(
      'data-content-width',
      'narrow',
    )
  })

  test.each(['owner', 'admin'] as const)(
    'shows %s one heading, the seven sections and the current values',
    async (role) => {
      await renderSettings(role)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Налаштування проєкту',
        }),
      ).toBeVisible()
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      expect(
        screen
          .getAllByRole('heading', { level: 2 })
          .map((heading) => heading.textContent),
      ).toEqual([
        'Загальне',
        'Статуси',
        'Мітки',
        'Шаблони',
        'Спринти',
        'Гості',
        'Архів і видалення',
      ])
      expect(screen.getByLabelText(NAME_LABEL)).toHaveValue('Website')
      expect(screen.getByLabelText(DESCRIPTION_LABEL)).toHaveValue(
        'The public site and its blog',
      )
      expect(screen.queryByLabelText('Ключ')).toBeNull()
    },
  )

  test('links back to the project', async () => {
    await renderSettings()

    expect(await screen.findByRole('link', { name: /Website/ })).toHaveAttribute(
      'href',
      '/workspaces/ada-lab/projects/WEB',
    )
  })

  test('shows a member the heading and the labels only', async () => {
    await renderSettings('member')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Налаштування проєкту',
      }),
    ).toBeVisible()
    expect(
      screen
        .getAllByRole('heading', { level: 2 })
        .map((heading) => heading.textContent),
    ).toEqual(['Мітки'])
    expect(screen.queryByLabelText(NAME_LABEL)).toBeNull()
    expect(screen.queryByRole('button', { name: ARCHIVE_BUTTON })).toBeNull()
  })

  test('shows a guest the not-found screen instead of the settings', async () => {
    await renderSettings('guest')

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Сторінку не знайдено',
      }),
    ).toBeVisible()
    expect(screen.queryByLabelText(NAME_LABEL)).toBeNull()
  })

  test.each([
    ['an unknown key', '/workspaces/ada-lab/projects/NOPE/settings'],
    ['a malformed key', '/workspaces/ada-lab/projects/web/settings'],
  ])('shows the not-found screen for %s', async (_name, url) => {
    await renderSettings('owner', url)

    expect(
      await screen.findByRole('heading', {
        level: 1,
        name: 'Сторінку не знайдено',
      }),
    ).toBeVisible()
  })

  describe('renaming', () => {
    test('saves the trimmed name and shows it in the sidebar', async () => {
      const { fetchMock } = await renderSettings()

      await screen.findByLabelText(NAME_LABEL)

      fillField(NAME_LABEL, '  Landing ')
      save()

      await waitFor(() => {
        expect(getRequestsOfMethod(fetchMock, 'PATCH')).toHaveLength(1)
      })

      const [request] = getRequestsOfMethod(fetchMock, 'PATCH')

      expect(new URL(request?.url ?? '').pathname).toBe(PROJECT_PATH)
      await expect(request?.json()).resolves.toEqual({
        name: 'Landing',
        description: 'The public site and its blog',
      })
      expect(
        await screen.findByRole('link', { name: /WEB\s*Landing/, hidden: true }),
      ).toBeInTheDocument()
    })

    test('stops a blank name at the field and sends nothing', async () => {
      const { fetchMock } = await renderSettings()

      await screen.findByLabelText(NAME_LABEL)

      fillField(NAME_LABEL, '   ')
      save()

      await waitFor(() => expect(screen.getByLabelText(NAME_LABEL)).toBeInvalid())

      expect(getRequestsOfMethod(fetchMock, 'PATCH')).toHaveLength(0)
    })

    test('shows the archived-project message when the project is archived', async () => {
      await renderSettings('owner', '/workspaces/ada-lab/projects/OLD/settings')

      await screen.findByLabelText(NAME_LABEL)

      fillField(NAME_LABEL, 'Older')
      save()

      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Проєкт в архіві: відновіть його, щоб змінити',
      )
    })
  })

  describe('archiving', () => {
    test('archives the project, takes it out of the sidebar and offers to restore it', async () => {
      const { fetchMock } = await renderSettings()

      expect(
        await screen.findByRole('link', { name: /WEB\s*Website/, hidden: true }),
      ).toBeInTheDocument()

      fireEvent.click(screen.getByRole('button', { name: ARCHIVE_BUTTON }))

      expect(
        await screen.findByRole('button', { name: RESTORE_BUTTON }),
      ).toBeVisible()

      const [request] = getRequestsOfMethod(fetchMock, 'POST')

      expect(new URL(request?.url ?? '').pathname).toBe(`${PROJECT_PATH}/archive`)
      expect(
        screen.queryByRole('link', { name: /WEB\s*Website/, hidden: true }),
      ).toBeNull()
    })

    test('restores an archived project into the sidebar', async () => {
      const { fetchMock } = await renderSettings(
        'owner',
        '/workspaces/ada-lab/projects/OLD/settings',
      )

      fireEvent.click(await screen.findByRole('button', { name: RESTORE_BUTTON }))

      expect(
        await screen.findByRole('button', { name: ARCHIVE_BUTTON }),
      ).toBeVisible()
      expect(
        await screen.findByRole('link', { name: /OLD\s*Old site/, hidden: true }),
      ).toBeInTheDocument()

      const [request] = getRequestsOfMethod(fetchMock, 'POST')

      expect(new URL(request?.url ?? '').pathname).toBe(
        '/api/v1/workspaces/ada-lab/projects/OLD/restore',
      )
    })

    test('shows an alert when archiving fails', async () => {
      const { fetchMock } = await renderSettings()

      await screen.findByRole('button', { name: ARCHIVE_BUTTON })

      fetchMock.mockImplementationOnce(() =>
        Promise.resolve(errorResponse(500, 'INTERNAL')),
      )
      fireEvent.click(screen.getByRole('button', { name: ARCHIVE_BUTTON }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Щось пішло не так')
    })
  })

  describe('sprints', () => {
    test.each(['owner', 'admin'] as const)(
      'lets %s switch sprints on, sending the flag, and then off again',
      async (role) => {
        const { fetchMock } = await renderSettings(role)

        fireEvent.click(
          await screen.findByRole('button', { name: SPRINTS_ON_BUTTON }),
        )

        expect(
          await screen.findByRole('button', { name: SPRINTS_OFF_BUTTON }),
        ).toBeVisible()

        const [request] = getRequestsOfMethod(fetchMock, 'PATCH')

        expect(new URL(request?.url ?? '').pathname).toBe(PROJECT_PATH)
        await expect(request?.clone().json()).resolves.toEqual({
          sprintsEnabled: true,
        })

        fireEvent.click(screen.getByRole('button', { name: SPRINTS_OFF_BUTTON }))

        expect(
          await screen.findByRole('button', { name: SPRINTS_ON_BUTTON }),
        ).toBeVisible()
      },
    )

    test('offers a member no switch', async () => {
      await renderSettings('member')

      await screen.findByRole('heading', { level: 2, name: 'Мітки' })

      expect(screen.queryByRole('button', { name: SPRINTS_ON_BUTTON })).toBeNull()
    })

    test('shows an alert when switching fails', async () => {
      const { fetchMock } = await renderSettings()

      await screen.findByRole('button', { name: SPRINTS_ON_BUTTON })

      fetchMock.mockImplementationOnce(() =>
        Promise.resolve(errorResponse(500, 'INTERNAL')),
      )
      fireEvent.click(screen.getByRole('button', { name: SPRINTS_ON_BUTTON }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Щось пішло не так')
    })

    test('keeps the switch disabled in an archived project', async () => {
      await renderSettings('owner', '/workspaces/ada-lab/projects/OLD/settings')

      expect(
        await screen.findByRole('button', { name: SPRINTS_ON_BUTTON }),
      ).toBeDisabled()
    })
  })

  describe('deleting', () => {
    async function openDeleteDialog() {
      const result = await renderSettings('owner')

      fireEvent.click(await screen.findByRole('button', { name: DELETE_BUTTON }))

      return { ...result, dialog: within(await screen.findByRole('dialog')) }
    }

    test('offers the owner the button', async () => {
      await renderSettings('owner')

      expect(
        await screen.findByRole('button', { name: DELETE_BUTTON }),
      ).toBeVisible()
    })

    test('hides the button from an admin', async () => {
      await renderSettings('admin')

      await screen.findByLabelText(NAME_LABEL)

      expect(screen.queryByRole('button', { name: DELETE_BUTTON })).toBeNull()
    })

    test('asks to type the key and sends nothing on opening', async () => {
      const { dialog, fetchMock } = await openDeleteDialog()

      expect(dialog.getByRole('heading', { name: 'Видалити проєкт?' })).toBeVisible()
      expect(dialog.getByText(/Website/)).toBeVisible()
      expect(dialog.getByLabelText(CONFIRM_LABEL)).toHaveValue('')
      expect(getRequestsOfMethod(fetchMock, 'DELETE')).toHaveLength(0)
    })

    test('stops the name instead of the key and sends nothing', async () => {
      const { dialog, fetchMock } = await openDeleteDialog()

      fillField(CONFIRM_LABEL, 'Website')
      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      await waitFor(() => expect(dialog.getByLabelText(CONFIRM_LABEL)).toBeInvalid())

      expect(dialog.getByLabelText(CONFIRM_LABEL)).toHaveAccessibleDescription(
        'Некоректне значення',
      )
      expect(getRequestsOfMethod(fetchMock, 'DELETE')).toHaveLength(0)
    })

    test('deletes with the right key, opens the list and drops the project', async () => {
      const { dialog, fetchMock, router } = await openDeleteDialog()

      fillField(CONFIRM_LABEL, 'WEB')
      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      await waitFor(() => {
        expect(router.state.location.pathname).toBe('/workspaces/ada-lab/projects')
      })

      const [request] = getRequestsOfMethod(fetchMock, 'DELETE')

      expect(new URL(request?.url ?? '').pathname).toBe(PROJECT_PATH)
      await expect(request?.json()).resolves.toEqual({ key: 'WEB' })
      expect(
        await screen.findByRole('heading', { level: 1, name: 'Проєкти' }),
      ).toBeVisible()
      await waitFor(() => {
        expect(
          screen.queryByRole('link', { name: /WEB\s*Website/, hidden: true }),
        ).toBeNull()
      })
    })

    test('shows a key the server rejected at the field', async () => {
      const { dialog, fetchMock, router } = await openDeleteDialog()

      fetchMock.mockImplementationOnce(() =>
        Promise.resolve(errorResponse(400, 'VALIDATION_FAILED', { key: 'INVALID' })),
      )

      fillField(CONFIRM_LABEL, 'WEB')
      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      await waitFor(() => expect(dialog.getByLabelText(CONFIRM_LABEL)).toBeInvalid())

      expect(router.state.location.pathname).toBe(SETTINGS_URL)
    })

    test('clears the typed key when the dialog is closed and opened again', async () => {
      const { dialog } = await openDeleteDialog()

      fillField(CONFIRM_LABEL, 'WE')
      fireEvent.click(dialog.getByRole('button', { name: 'Закрити' }))
      fireEvent.click(screen.getByRole('button', { name: DELETE_BUTTON }))

      expect(
        within(await screen.findByRole('dialog')).getByLabelText(CONFIRM_LABEL),
      ).toHaveValue('')
    })
  })
})
