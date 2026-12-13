import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, type TaskTemplate, type WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { TAB_ID } from '@shared/api'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { fakeSocket } from '@shared/testing/fake-socket'
import { getField } from '@shared/testing/get-field'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { BUG_LABEL, DESIGN_LABEL, LABELS } from '@features/labels/testing'
import {
  ARCHIVED_PROJECT,
  PROJECT,
  SECOND_PROJECT,
} from '@features/projects/testing'
import {
  BUG_TEMPLATE,
  IDEA_TEMPLATE,
  TASK_TEMPLATES,
  stubTasksApi,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const SETTINGS_URL = '/workspaces/ada-lab/projects/WEB/settings/templates'

const TEMPLATES_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/task-templates'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const SPRINT_PROJECT = { ...PROJECT, sprintsEnabled: true }

interface RenderSectionOptions {
  role?: WorkspaceRole
  url?: string
  templates?: readonly TaskTemplate[]
  hasSprints?: boolean
}

async function renderSection({
  role = 'owner',
  url = SETTINGS_URL,
  templates = TASK_TEMPLATES,
  hasSprints = false,
}: RenderSectionOptions = {}) {
  const api = stubTasksApi(
    { ...WORKSPACE, role },
    [hasSprints ? SPRINT_PROJECT : PROJECT, ARCHIVED_PROJECT],
    { templates, labels: LABELS },
  )

  const result = await renderRoute(url)

  const heading = await screen.findByRole('heading', { level: 2, name: 'Шаблони' })

  const element = heading.closest('section')

  if (!element) throw new Error('No templates section')

  return { ...api, ...result, section: within(element) }
}

type FetchMock = Awaited<ReturnType<typeof renderSection>>['fetchMock']

function requestsOf(fetchMock: FetchMock, method: string) {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .filter((request) => request.method === method)
}

function type(dialog: ReturnType<typeof within>, label: string, value: string) {
  fireEvent.change(getField(label, dialog), { target: { value } })
}

describe('ProjectTaskTemplatesSection', () => {
  beforeEach(() => stubMatchMedia(true))

  test('lists the templates by name with the prefix and the labels as chips', async () => {
    const { section } = await renderSection()

    const rows = await section.findAllByRole('listitem')

    expect(rows).toHaveLength(2)
    expect(rows[0]).toHaveTextContent('Баг')
    expect(rows[0]).toHaveTextContent('Баг:')
    expect(section.getByText('bug')).toBeVisible()
    expect(rows[1]).toHaveTextContent('Ідея')
  })

  test('shows only the labels the project still has', async () => {
    const { section } = await renderSection({
      templates: [
        {
          ...BUG_TEMPLATE,
          labelIds: [BUG_LABEL.id, 'c0000000-0000-4000-8000-0000000000ff'],
        },
      ],
    })

    await section.findByText('bug')

    expect(section.getAllByRole('listitem')).toHaveLength(1)
    expect(section.queryByText('c0000000-0000-4000-8000-0000000000ff')).toBeNull()
  })

  test('reads the templates again when another tab deletes a label', async () => {
    const { section, fetchMock } = await renderSection()

    await section.findByText('bug')

    act(() => fakeSocket.serverConnects())

    const before = countRequests(fetchMock, TEMPLATES_PATH)

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.LABEL_DELETED, {
        originId: '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b',
        projectId: PROJECT.id,
        labelId: BUG_LABEL.id,
      })
    })

    await waitFor(() => {
      expect(countRequests(fetchMock, TEMPLATES_PATH)).toBeGreaterThan(before)
    })
  })

  test('shows a template another tab renamed, without a reload', async () => {
    const { section, setTemplates } = await renderSection()

    await section.findByText('Баг')

    act(() => fakeSocket.serverConnects())

    const renamed = { ...BUG_TEMPLATE, name: 'Дефект' }

    setTemplates([renamed, IDEA_TEMPLATE])
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.TASK_TEMPLATE_UPDATED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        template: renamed,
      })
    })

    expect(await section.findByText('Дефект')).toBeVisible()
    expect(section.queryByText('Баг')).toBeNull()
  })

  test.each([
    [SOCKET_EVENT.TASK_TEMPLATE_CREATED, { template: BUG_TEMPLATE }],
    [SOCKET_EVENT.TASK_TEMPLATE_UPDATED, { template: BUG_TEMPLATE }],
    [SOCKET_EVENT.TASK_TEMPLATE_DELETED, { templateId: BUG_TEMPLATE.id }],
  ])('reads the templates again on %s of another tab', async (event, data) => {
    const { section, fetchMock } = await renderSection()

    await section.findByText('Баг')

    act(() => fakeSocket.serverConnects())

    const before = countRequests(fetchMock, TEMPLATES_PATH)

    act(() => {
      fakeSocket.serverEmits(event, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        ...data,
      })
    })

    await waitFor(() => {
      expect(countRequests(fetchMock, TEMPLATES_PATH)).toBeGreaterThan(before)
    })
  })

  test.each([
    ['the echo of its own change', TAB_ID, PROJECT.id],
    ['an event of another project', OTHER_TAB_ID, SECOND_PROJECT.id],
  ])('does not read the templates again on %s', async (_, originId, projectId) => {
    const { section, fetchMock } = await renderSection()

    await section.findByText('Баг')

    act(() => fakeSocket.serverConnects())

    const before = countRequests(fetchMock, TEMPLATES_PATH)

    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.TASK_TEMPLATE_UPDATED, {
        originId,
        projectId,
        template: BUG_TEMPLATE,
      })
    })

    await act(async () => {
      await Promise.resolve()
    })

    expect(countRequests(fetchMock, TEMPLATES_PATH)).toBe(before)
  })

  test.each(['owner', 'admin'] as const)(
    'is in the settings of %s',
    async (role) => {
      const { section } = await renderSection({ role })

      expect(await section.findByText('Баг')).toBeVisible()
    },
  )

  test('shows placeholder rows while the templates load', async () => {
    const api = stubTasksApi(WORKSPACE, [PROJECT], { templates: TASK_TEMPLATES })

    const release = holdRequests(api.fetchMock, TEMPLATES_PATH)

    await renderRoute(SETTINGS_URL)

    const loading = await screen.findByRole('status', {
      name: 'Завантаження шаблонів',
    })

    expect(loading).toHaveAttribute('aria-busy', 'true')

    release()

    expect(await screen.findByText('Баг')).toBeVisible()
  })

  test('shows a load error with a retry', async () => {
    const api = stubTasksApi(WORKSPACE, [PROJECT], { templates: TASK_TEMPLATES })

    api.failTemplates(true)

    await renderRoute(SETTINGS_URL)

    expect(await screen.findByText('Не вдалося завантажити шаблони')).toBeVisible()

    api.failTemplates(false)
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByText('Баг')).toBeVisible()
  })

  test('says so when the project has no templates', async () => {
    const { section } = await renderSection({ templates: [] })

    expect(await section.findByText('Шаблонів ще немає')).toBeVisible()
    expect(section.queryByRole('list')).toBeNull()
  })

  test('lists the templates of an archived project without buttons', async () => {
    const { section } = await renderSection({
      url: '/workspaces/ada-lab/projects/OLD/settings/templates',
      templates: TASK_TEMPLATES,
    })

    expect(await section.findByText('Баг')).toBeVisible()
    expect(
      section.getByText('Проєкт в архіві: відновіть його, щоб змінити шаблони'),
    ).toBeVisible()
    expect(section.queryByRole('button')).toBeNull()
  })

  describe('adding', () => {
    async function openAddDialog(options: RenderSectionOptions = {}) {
      const result = await renderSection(options)

      fireEvent.click(await screen.findByRole('button', { name: 'Додати шаблон' }))

      const dialog = within(await screen.findByRole('dialog'))

      await dialog.findByRole('combobox', { name: 'Мітки' })

      return { ...result, dialog }
    }

    test('opens an empty form with the fields of a task', async () => {
      const { dialog } = await openAddDialog()

      expect(dialog.getByRole('heading', { name: 'Новий шаблон' })).toBeVisible()

      for (const label of [
        'Назва',
        'Початок назви задачі',
        'Опис',
        'Пріоритет',
        'Оцінка',
      ]) {
        expect(getField(label, dialog)).toBeVisible()
      }

      expect(dialog.getByLabelText('Назва')).toHaveValue('')
      expect(dialog.getByLabelText('Пріоритет')).toHaveValue('none')
      expect(dialog.queryByLabelText('Поінти')).toBeNull()
    })

    test('has the points only when the project has sprints', async () => {
      const { dialog } = await openAddDialog({ hasSprints: true })

      expect(dialog.getByLabelText('Поінти')).toHaveValue('')
    })

    test('creates a template and lists it at once', async () => {
      const { fetchMock, dialog, section } = await openAddDialog({
        hasSprints: true,
      })

      type(dialog, 'Назва', ' Фіча ')
      type(dialog, 'Початок назви задачі', 'Фіча:')
      type(dialog, 'Опис', 'Що потрібно зробити')
      type(dialog, 'Пріоритет', 'high')
      type(dialog, 'Оцінка', '1г 30хв')
      type(dialog, 'Поінти', '5')
      fireEvent.click(dialog.getByRole('combobox', { name: 'Мітки' }))
      fireEvent.click(await screen.findByRole('option', { name: /design/ }))
      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      expect(await section.findByText('Фіча')).toBeVisible()

      const [post] = requestsOf(fetchMock, 'POST')

      expect(new URL(post?.url ?? '').pathname).toBe(TEMPLATES_PATH)
      await expect(post?.json()).resolves.toEqual({
        name: 'Фіча',
        titlePrefix: 'Фіча:',
        description: 'Що потрібно зробити',
        labelIds: [DESIGN_LABEL.id],
        priority: 'high',
        estimateMinutes: 90,
        points: 5,
      })
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })

    test('stops an empty name at the field and sends nothing', async () => {
      const { fetchMock, dialog } = await openAddDialog()

      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      await waitFor(() => expect(dialog.getByLabelText('Назва')).toBeInvalid())

      expect(dialog.getByLabelText('Назва')).toHaveAccessibleDescription(
        "Обов'язкове поле",
      )
      expect(requestsOf(fetchMock, 'POST')).toHaveLength(0)
    })

    test('refuses an estimate off the 15-minute step', async () => {
      const { fetchMock, dialog } = await openAddDialog()

      type(dialog, 'Назва', 'Фіча')
      type(dialog, 'Оцінка', '1h 10m')
      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      expect(await dialog.findByText('Крок — 15 хвилин')).toBeVisible()
      expect(requestsOf(fetchMock, 'POST')).toHaveLength(0)
    })

    test('shows a name taken in the project at the field', async () => {
      const { dialog } = await openAddDialog()

      type(dialog, 'Назва', 'баг')
      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      await waitFor(() => expect(dialog.getByLabelText('Назва')).toBeInvalid())

      expect(dialog.getByLabelText('Назва')).toHaveAccessibleDescription(
        'Ця назва вже зайнята',
      )
      expect(screen.getByRole('dialog')).toBeVisible()
    })

    test('shows a label deleted meanwhile at the labels field', async () => {
      const { dialog, rejectLabels } = await openAddDialog()

      fireEvent.click(dialog.getByRole('combobox', { name: 'Мітки' }))
      fireEvent.click(await screen.findByRole('option', { name: /design/ }))

      rejectLabels(true)

      type(dialog, 'Назва', 'Фіча')
      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      expect(await dialog.findByText('Некоректне значення')).toBeVisible()
    })

    test('leaves a label that was deleted after the form opened out of the request', async () => {
      const { dialog, fetchMock, setLabels } = await openAddDialog()

      fireEvent.click(dialog.getByRole('combobox', { name: 'Мітки' }))
      fireEvent.click(await screen.findByRole('option', { name: /design/ }))

      act(() => fakeSocket.serverConnects())
      setLabels(LABELS.filter(({ id }) => id !== DESIGN_LABEL.id))
      act(() => {
        fakeSocket.serverEmits(SOCKET_EVENT.LABEL_DELETED, {
          originId: '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b',
          projectId: PROJECT.id,
          labelId: DESIGN_LABEL.id,
        })
      })

      await waitFor(() =>
        expect(dialog.queryByRole('button', { name: 'Прибрати design' })).toBeNull(),
      )

      type(dialog, 'Назва', 'Фіча')
      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      await waitFor(() => expect(requestsOf(fetchMock, 'POST')).toHaveLength(1))
      await expect(requestsOf(fetchMock, 'POST')[0]?.json()).resolves.toMatchObject({
        labelIds: [],
      })
    })

    test('shows the general error, keeps the dialog and what was typed', async () => {
      const { dialog, failTemplateSave } = await openAddDialog()

      failTemplateSave(true)

      type(dialog, 'Назва', 'Фіча')
      fireEvent.click(dialog.getByRole('button', { name: 'Додати' }))

      expect(await dialog.findByRole('alert')).toHaveTextContent(
        'Щось пішло не так. Спробуйте ще раз',
      )
      expect(dialog.getByLabelText('Назва')).toHaveValue('Фіча')
    })
  })

  describe('changing', () => {
    async function openEditDialog(name = 'Баг', options: RenderSectionOptions = {}) {
      const result = await renderSection(options)

      fireEvent.click(
        await screen.findByRole('button', { name: `Змінити шаблон ${name}` }),
      )

      const dialog = within(await screen.findByRole('dialog'))

      await dialog.findByRole('combobox', { name: 'Мітки' })

      return { ...result, dialog }
    }

    test('opens with the values of the template', async () => {
      const { dialog } = await openEditDialog('Баг', { hasSprints: true })

      expect(dialog.getByRole('heading', { name: 'Змінити шаблон' })).toBeVisible()
      expect(dialog.getByLabelText('Назва')).toHaveValue('Баг')
      expect(dialog.getByLabelText('Початок назви задачі')).toHaveValue('Баг:')
      expect(dialog.getByLabelText('Опис')).toHaveValue('Кроки відтворення')
      expect(dialog.getByLabelText('Пріоритет')).toHaveValue('high')
      expect(getField('Оцінка', dialog)).toHaveValue('1г')
      expect(dialog.getByLabelText('Поінти')).toHaveValue('3')
      expect(dialog.getByRole('button', { name: 'Прибрати bug' })).toBeVisible()
    })

    test('saves the change and shows it in the list', async () => {
      const { fetchMock, dialog, section } = await openEditDialog()

      type(dialog, 'Назва', 'Дефект')
      fireEvent.click(dialog.getByRole('button', { name: 'Прибрати bug' }))
      fireEvent.click(dialog.getByRole('button', { name: 'Зберегти' }))

      expect(await section.findByText('Дефект')).toBeVisible()
      expect(section.queryByText('Баг')).toBeNull()

      const [patch] = requestsOf(fetchMock, 'PATCH')

      expect(new URL(patch?.url ?? '').pathname).toBe(
        `${TEMPLATES_PATH}/${BUG_TEMPLATE.id}`,
      )
      await expect(patch?.json()).resolves.toMatchObject({
        name: 'Дефект',
        labelIds: [],
        estimateMinutes: 60,
      })
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })

    test('shows a name that another template has at the field', async () => {
      const { dialog } = await openEditDialog()

      type(dialog, 'Назва', 'ідея')
      fireEvent.click(dialog.getByRole('button', { name: 'Зберегти' }))

      await waitFor(() => expect(dialog.getByLabelText('Назва')).toBeInvalid())

      expect(dialog.getByLabelText('Назва')).toHaveAccessibleDescription(
        'Ця назва вже зайнята',
      )
    })
  })

  describe('deleting', () => {
    async function openDeleteDialog() {
      const result = await renderSection()

      fireEvent.click(
        await screen.findByRole('button', { name: 'Видалити шаблон Баг' }),
      )

      return { ...result, dialog: within(await screen.findByRole('dialog')) }
    }

    test('asks first, naming the template, and sends nothing on opening', async () => {
      const { dialog, fetchMock } = await openDeleteDialog()

      expect(dialog.getByRole('heading', { name: 'Видалити шаблон?' })).toBeVisible()
      expect(
        dialog.getByText(
          'Шаблон «Баг» буде видалено. Створені з нього задачі не зміняться.',
        ),
      ).toBeVisible()
      expect(requestsOf(fetchMock, 'DELETE')).toHaveLength(0)
    })

    test('deletes the template on confirming and drops it from the list', async () => {
      const { dialog, fetchMock, section } = await openDeleteDialog()

      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      await waitFor(() => expect(section.queryByText('Баг')).toBeNull())

      const [request] = requestsOf(fetchMock, 'DELETE')

      expect(new URL(request?.url ?? '').pathname).toBe(
        `${TEMPLATES_PATH}/${BUG_TEMPLATE.id}`,
      )
      expect(section.getByText(IDEA_TEMPLATE.name)).toBeVisible()
    })

    test('keeps the template when the dialog is cancelled', async () => {
      const { dialog, fetchMock, section } = await openDeleteDialog()

      fireEvent.click(dialog.getByRole('button', { name: 'Скасувати' }))

      expect(requestsOf(fetchMock, 'DELETE')).toHaveLength(0)
      expect(section.getByText('Баг')).toBeVisible()
    })

    test('shows an alert when the delete fails and keeps the template', async () => {
      const { dialog, fetchMock, section } = await openDeleteDialog()

      fetchMock.mockImplementationOnce(() =>
        Promise.resolve(errorResponse(500, 'INTERNAL')),
      )
      fireEvent.click(dialog.getByRole('button', { name: 'Видалити' }))

      expect(await screen.findByRole('alert')).toHaveTextContent('Щось пішло не так')
      expect(section.getByText('Баг')).toBeVisible()
    })
  })
})
