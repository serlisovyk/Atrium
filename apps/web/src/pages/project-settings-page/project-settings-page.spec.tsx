import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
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

const DANGER_URL = '/workspaces/ada-lab/projects/WEB/settings/danger'

const SPRINTS_URL = '/workspaces/ada-lab/projects/WEB/settings/sprints'

const ARCHIVED_SETTINGS_URL = '/workspaces/ada-lab/projects/OLD/settings'

const MENU_LABELS = [
  'Загальне',
  'Статуси',
  'Мітки',
  'Шаблони',
  'Спринти',
  'Доступ',
  'Небезпечна зона',
]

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

function getMenuLabels() {
  const menu = screen.getByRole('navigation', { name: 'Розділи' })

  return within(menu)
    .getAllByRole('link')
    .map(({ textContent }) => textContent)
}

function getCardTitles() {
  return screen
    .getAllByRole('heading', { level: 2 })
    .map(({ textContent }) => textContent)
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
    'shows %s one heading, the menu of seven sections and the general card',
    async (role) => {
      await renderSettings(role)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Налаштування проєкту',
        }),
      ).toBeVisible()
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      expect(getMenuLabels()).toEqual(MENU_LABELS)
      expect(getCardTitles()).toEqual(['Загальне', 'Іконка'])
      expect(screen.getByLabelText(NAME_LABEL)).toHaveValue('Website')
      expect(screen.getByLabelText(DESCRIPTION_LABEL)).toHaveValue(
        'The public site and its blog',
      )
      expect(screen.queryByLabelText('Ключ')).toBeNull()
    },
  )

  describe('sections', () => {
    test.each([
      ['general', 'Загальне'],
      ['statuses', 'Статуси'],
      ['labels', 'Мітки'],
      ['templates', 'Шаблони'],
      ['sprints', 'Спринти'],
      ['access', 'Доступ'],
      ['danger', 'Небезпечна зона'],
    ])('opens only the %s card at its own address', async (section, title) => {
      await renderSettings('owner', `${SETTINGS_URL}/${section}`)

      expect(
        await screen.findByRole('heading', { level: 2, name: title }),
      ).toBeVisible()
      expect(getCardTitles()).toEqual(
        section === 'general' ? [title, 'Іконка'] : [title],
      )
      expect(screen.getByRole('link', { name: title })).toHaveAttribute(
        'aria-current',
        'page',
      )
    })

    test('marks the general section on the plain settings address', async () => {
      await renderSettings()

      expect(await screen.findByRole('link', { name: 'Загальне' })).toHaveAttribute(
        'aria-current',
        'page',
      )
      expect(screen.getByRole('link', { name: 'Статуси' })).not.toHaveAttribute(
        'aria-current',
      )
    })

    test('opens a section by a click and leaves the address to share', async () => {
      const { router } = await renderSettings()

      fireEvent.click(await screen.findByRole('link', { name: 'Статуси' }))

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Статуси' }),
      ).toBeVisible()
      expect(getCardTitles()).toEqual(['Статуси'])
      expect(router.state.location.pathname).toBe(`${SETTINGS_URL}/statuses`)
    })

    test('walks the sections with back and forward', async () => {
      const { router } = await renderSettings()

      fireEvent.click(await screen.findByRole('link', { name: 'Мітки' }))
      await screen.findByRole('heading', { level: 2, name: 'Мітки' })

      act(() => router.history.back())

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Загальне' }),
      ).toBeVisible()

      act(() => router.history.forward())

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Мітки' }),
      ).toBeVisible()
    })

    test('puts the danger colour on the border and the title of the danger card', () => {
      const css = readFileSync(
        join(
          import.meta.dirname,
          '../../features/projects/components/project-archive-section/project-archive-section.module.css',
        ),
        'utf8',
      )

      expect(css).toMatch(/border-color: *var[(]--color-danger[)]/)
      expect(css).toMatch(/[\s{]color: *var[(]--color-danger[)]/)
    })

    test.each([
      ['an unknown section', `${SETTINGS_URL}/nope`],
      ['a section with another case', `${SETTINGS_URL}/Statuses`],
    ])('shows the not-found screen for %s', async (_name, url) => {
      await renderSettings('owner', url)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Сторінку не знайдено',
        }),
      ).toBeVisible()
      expect(screen.queryByLabelText(NAME_LABEL)).toBeNull()
    })

    test('shows a member the not-found screen for a section the role may not see', async () => {
      await renderSettings('member', `${SETTINGS_URL}/statuses`)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Сторінку не знайдено',
        }),
      ).toBeVisible()
    })

    test('shows a guest the not-found screen for a section address', async () => {
      await renderSettings('guest', `${SETTINGS_URL}/labels`)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Сторінку не знайдено',
        }),
      ).toBeVisible()
    })

    test.each([
      ['plain settings', SETTINGS_URL, 'Загальне · Налаштування · WEB · Atrium'],
      [
        'statuses',
        `${SETTINGS_URL}/statuses`,
        'Статуси · Налаштування · WEB · Atrium',
      ],
      ['danger', DANGER_URL, 'Небезпечна зона · Налаштування · WEB · Atrium'],
    ])('titles the tab by the section for %s', async (_name, url, title) => {
      await renderSettings('owner', url)

      await screen.findAllByRole('heading', { level: 2 })

      await waitFor(() => expect(document.title).toBe(title))
    })
  })

  describe('menu', () => {
    test('is a navigation of links on a wide screen', async () => {
      await renderSettings()

      const menu = await screen.findByRole('navigation', { name: 'Розділи' })

      expect(within(menu).getAllByRole('link')).toHaveLength(7)
      expect(screen.queryByRole('combobox', { name: 'Розділ' })).toBeNull()
    })

    test('is a select above the card on a narrow screen, choosing an option opens the section', async () => {
      stubMatchMedia(false)

      const { router } = await renderSettings()

      const select = await screen.findByRole('combobox', { name: 'Розділ' })

      expect(screen.queryByRole('navigation', { name: 'Розділи' })).toBeNull()
      expect(select).toHaveValue('general')
      expect(
        within(select)
          .getAllByRole('option')
          .map(({ textContent }) => textContent),
      ).toEqual(MENU_LABELS)

      fireEvent.change(select, { target: { value: 'access' } })

      expect(
        await screen.findByRole('heading', { level: 2, name: 'Доступ' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe(`${SETTINGS_URL}/access`)
      expect(screen.getByRole('combobox', { name: 'Розділ' })).toHaveValue('access')
    })

    test('lists only the labels for a member', async () => {
      await renderSettings('member')

      await screen.findByRole('heading', { level: 2, name: 'Мітки' })

      expect(getMenuLabels()).toEqual(['Мітки'])
    })
  })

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
    expect(getCardTitles()).toEqual(['Мітки'])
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
      await renderSettings('owner', ARCHIVED_SETTINGS_URL)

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
      const { fetchMock } = await renderSettings('owner', DANGER_URL)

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
        `${ARCHIVED_SETTINGS_URL}/danger`,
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
      const { fetchMock } = await renderSettings('owner', DANGER_URL)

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
        const { fetchMock } = await renderSettings(role, SPRINTS_URL)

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
      expect(screen.queryByRole('link', { name: 'Спринти' })).toBeNull()
    })

    test('shows an alert when switching fails', async () => {
      const { fetchMock } = await renderSettings('owner', SPRINTS_URL)

      await screen.findByRole('button', { name: SPRINTS_ON_BUTTON })

      fetchMock.mockImplementationOnce(() =>
        Promise.resolve(errorResponse(500, 'INTERNAL')),
      )
      fireEvent.click(screen.getByRole('button', { name: SPRINTS_ON_BUTTON }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Щось пішло не так')
    })

    test('keeps the switch disabled in an archived project', async () => {
      await renderSettings('owner', `${ARCHIVED_SETTINGS_URL}/sprints`)

      expect(
        await screen.findByRole('button', { name: SPRINTS_ON_BUTTON }),
      ).toBeDisabled()
    })
  })

  describe('deleting', () => {
    async function openDeleteDialog() {
      const result = await renderSettings('owner', DANGER_URL)

      fireEvent.click(await screen.findByRole('button', { name: DELETE_BUTTON }))

      return { ...result, dialog: within(await screen.findByRole('dialog')) }
    }

    test('offers the owner the button', async () => {
      await renderSettings('owner', DANGER_URL)

      expect(
        await screen.findByRole('button', { name: DELETE_BUTTON }),
      ).toBeVisible()
    })

    test('hides the button from an admin', async () => {
      await renderSettings('admin', DANGER_URL)

      await screen.findByRole('button', { name: ARCHIVE_BUTTON })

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

      expect(router.state.location.pathname).toBe(DANGER_URL)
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
