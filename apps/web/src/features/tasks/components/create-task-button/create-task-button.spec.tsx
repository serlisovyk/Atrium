import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import {
  SOCKET_EVENT,
  type Task,
  type TaskTemplate,
  type WorkspaceRole,
} from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { fillField } from '@shared/testing/fill-field'
import { getField } from '@shared/testing/get-field'
import { pickDate } from '@shared/testing/pick-date'
import { refocusWindow } from '@shared/testing/refocus-window'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { BUG_LABEL, DESIGN_LABEL, LABELS } from '@features/labels/testing'
import { REGULAR_MEMBER } from '@features/members/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { useCreateTaskStore } from '../../create-task-store'
import { getLocalDate } from '../../utils'
import {
  BUG_TEMPLATE,
  FOOTER_TASK,
  IDEA_TEMPLATE,
  IN_PROGRESS_STATUS,
  TASK_TEMPLATES,
  TODO_STATUS,
  stubTasksApi,
} from '../../testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const NEW_TASK = { name: 'Нова задача' }

const SPRINT_PROJECT = { ...PROJECT, sprintsEnabled: true }

interface RenderProjectOptions {
  role?: WorkspaceRole
  url?: string
  tasks?: readonly Task[]
  areStatusesFailing?: boolean
  templates?: readonly TaskTemplate[]
  areTemplatesFailing?: boolean
  hasSprints?: boolean
}

async function renderProject({
  role = 'member',
  url = PROJECT_URL,
  tasks = [],
  areStatusesFailing = false,
  templates = [],
  areTemplatesFailing = false,
  hasSprints = false,
}: RenderProjectOptions = {}) {
  const project = hasSprints ? SPRINT_PROJECT : PROJECT

  const api = stubTasksApi({ ...WORKSPACE, role }, [project, ARCHIVED_PROJECT], {
    tasks,
    templates,
    labels: LABELS,
  })

  api.failStatuses(areStatusesFailing)
  api.failTasks(areStatusesFailing)
  api.failTemplates(areTemplatesFailing)

  const result = await renderRoute(url)

  await screen.findByRole('heading', { level: 1 })

  return { ...api, ...result }
}

async function openDialog() {
  fireEvent.click(await screen.findByRole('button', NEW_TASK))

  const dialog = within(await screen.findByRole('dialog', NEW_TASK))

  await waitFor(() => expect(dialog.queryByRole('status')).toBeNull())

  return dialog
}

type FetchMock = Awaited<ReturnType<typeof renderProject>>['fetchMock']

function requestsOf(fetchMock: FetchMock, method: string) {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .filter((request) => request.method === method)
}

async function bodiesOf(fetchMock: FetchMock, method: string) {
  const bodies: unknown[] = []

  for (const request of requestsOf(fetchMock, method)) {
    bodies.push(await request.clone().json())
  }

  return bodies
}

describe('CreateTaskButton', () => {
  beforeEach(() => stubMatchMedia(true))

  test.each(['owner', 'admin', 'member'] as const)(
    'is offered to a %s on an active project',
    async (role) => {
      await renderProject({ role })

      expect(await screen.findByRole('button', NEW_TASK)).toBeVisible()
    },
  )

  test('is not offered to a guest', async () => {
    await renderProject({ role: 'guest', tasks: [FOOTER_TASK] })

    await screen.findByText('Draw the footer')

    expect(screen.queryByRole('button', NEW_TASK)).toBeNull()
  })

  test('is not offered on an archived project', async () => {
    await renderProject({
      role: 'owner',
      url: '/workspaces/ada-lab/projects/OLD',
      tasks: [{ ...FOOTER_TASK, key: 'OLD-1' }],
    })

    await screen.findByText('Draw the footer')

    expect(screen.queryByRole('button', NEW_TASK)).toBeNull()
  })

  test('opens a dialog with the fields of a task, the first one in focus', async () => {
    await renderProject()

    const dialog = await openDialog()

    expect(dialog.getByLabelText('Назва')).toBeVisible()
    expect(dialog.getByLabelText('Статус')).toHaveValue(TODO_STATUS.id)
    expect(dialog.getByLabelText('Виконавець')).toHaveValue('')
    expect(dialog.getByLabelText('Пріоритет')).toHaveValue('none')
    expect(dialog.getByRole('button', { name: /^Дедлайн/ })).toHaveTextContent(
      'Не вибрано',
    )
    expect(getField('Оцінка', dialog)).toHaveValue('')
    expect(dialog.getByRole('button', { name: 'Створити' })).toBeVisible()
  })

  test('opens a wide dialog', async () => {
    await renderProject()
    await openDialog()

    expect(screen.getByRole('dialog', NEW_TASK)).toHaveAttribute('data-size', 'wide')
  })

  test('offers the statuses of the project and the members who are not guests', async () => {
    await renderProject()

    const dialog = await openDialog()

    const options = (label: string) =>
      dialog
        .getAllByLabelText(label)
        .flatMap((field) => [...field.querySelectorAll('option')])
        .map(({ textContent }) => textContent)

    expect(options('Статус')).toEqual(['Backlog', 'To do', 'In progress', 'Done'])
    expect(options('Виконавець')).toEqual([
      'Не призначено',
      'Ada',
      'Grace',
      'Alan',
      'Linus',
    ])
  })

  test('creates a task with a ready estimate as minutes', async () => {
    const { fetchMock } = await renderProject({ url: PROJECT_URL })

    const dialog = await openDialog()

    fillField('Назва', 'Draw the footer')
    fireEvent.focus(getField('Оцінка', dialog))
    fireEvent.click(dialog.getByRole('option', { name: '2г', hidden: true }))
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    await waitFor(async () =>
      expect(await bodiesOf(fetchMock, 'POST')).toHaveLength(1),
    )

    const [created] = await bodiesOf(fetchMock, 'POST')

    expect(created).toMatchObject({ estimateMinutes: 120 })
  })

  test('creates a task with an own estimate «1г 45хв» as 105 minutes', async () => {
    const { fetchMock } = await renderProject({ url: PROJECT_URL })

    const dialog = await openDialog()

    fillField('Назва', 'Draw the footer')
    fillField('Оцінка', '1г 45хв')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    await waitFor(async () =>
      expect(await bodiesOf(fetchMock, 'POST')).toHaveLength(1),
    )

    const [created] = await bodiesOf(fetchMock, 'POST')

    expect(created).toMatchObject({ estimateMinutes: 105 })
  })

  test('has no long hint under the estimate', async () => {
    await renderProject()

    const dialog = await openDialog()

    expect(dialog.queryByText(/Наприклад/)).toBeNull()
  })

  test('creates WEB-1 with the estimate «1г 30хв» and shows it in To do', async () => {
    const { fetchMock } = await renderProject({ url: PROJECT_URL })

    const dialog = await openDialog()

    fillField('Назва', 'Draw the footer')
    fillField('Оцінка', '1г 30хв')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    const heading = await screen.findByRole('heading', { level: 2, name: 'To do' })
    const group = heading.closest('section')

    if (!group) throw new Error('No group')

    expect(await within(group).findByText('WEB-1')).toBeVisible()
    expect(within(group).getByText('Draw the footer')).toBeVisible()

    const [created] = await bodiesOf(fetchMock, 'POST')

    expect(created).toMatchObject({
      title: 'Draw the footer',
      estimateMinutes: 90,
      assigneeId: null,
      dueDate: null,
      priority: 'none',
    })
    await waitFor(() => expect(screen.queryByRole('dialog', NEW_TASK)).toBeNull())
  })

  test('sends every field that was filled', async () => {
    const { fetchMock } = await renderProject()

    const dialog = await openDialog()

    fillField('Назва', ' Fix the menu ')
    fillField('Статус', IN_PROGRESS_STATUS.id)
    fillField('Виконавець', REGULAR_MEMBER.userId)
    fillField('Пріоритет', 'urgent')
    pickDate('Дедлайн', 'Завтра')
    fillField('Оцінка', '2h')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    const heading = await screen.findByRole('heading', {
      level: 2,
      name: 'In progress',
    })

    const group = heading.closest('section')

    if (!group) throw new Error('No group')

    expect(await within(group).findByText('Fix the menu')).toBeVisible()

    const [created] = await bodiesOf(fetchMock, 'POST')

    const tomorrow = new Date()

    tomorrow.setDate(tomorrow.getDate() + 1)

    expect(created).toMatchObject({
      title: 'Fix the menu',
      statusId: IN_PROGRESS_STATUS.id,
      assigneeId: REGULAR_MEMBER.userId,
      dueDate: getLocalDate(tomorrow),
      estimateMinutes: 120,
      priority: 'urgent',
    })
    expect(requestsOf(fetchMock, 'POST')).toHaveLength(1)
    expect(requestsOf(fetchMock, 'PATCH')).toHaveLength(0)
  })

  test('sends the default status of the project when it was not changed', async () => {
    const { fetchMock } = await renderProject()

    const dialog = await openDialog()

    fillField('Назва', 'An idea')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    await screen.findByText('An idea')

    const [created] = await bodiesOf(fetchMock, 'POST')

    expect(created).toMatchObject({ statusId: TODO_STATUS.id })
    expect(requestsOf(fetchMock, 'PATCH')).toHaveLength(0)
  })

  test('refuses an estimate that is not a multiple of 15 minutes and sends nothing', async () => {
    const { fetchMock } = await renderProject()

    const dialog = await openDialog()

    fillField('Назва', 'Draw the footer')
    fillField('Оцінка', '1h 10m')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await dialog.findByText('Крок — 15 хвилин')).toBeVisible()
    expect(getField('Оцінка', dialog)).toHaveAttribute('aria-invalid', 'true')
    expect(requestsOf(fetchMock, 'POST')).toHaveLength(0)
  })

  test('requires a title and sends nothing', async () => {
    const { fetchMock } = await renderProject()

    const dialog = await openDialog()

    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await dialog.findByText("Обов'язкове поле")).toBeVisible()
    expect(requestsOf(fetchMock, 'POST')).toHaveLength(0)
  })

  test('shows the general error and keeps the dialog when the server fails', async () => {
    const { failCreate } = await renderProject()

    failCreate(true)

    const dialog = await openDialog()

    fillField('Назва', 'Draw the footer')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(dialog.getByLabelText('Назва')).toHaveValue('Draw the footer')
  })

  test('shows an error with a retry when the statuses fail to load', async () => {
    await renderProject({ areStatusesFailing: true })

    const dialog = await openDialog()

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Не вдалося завантажити статуси та учасників',
    )
    expect(dialog.queryByLabelText('Назва')).toBeNull()
  })

  test('starts empty again after it was closed', async () => {
    await renderProject()

    const dialog = await openDialog()

    fillField('Назва', 'Draw the footer')
    fireEvent.click(dialog.getByRole('button', { name: 'Закрити' }))

    await waitFor(() => expect(screen.queryByRole('dialog', NEW_TASK)).toBeNull())

    const reopened = await openDialog()

    expect(reopened.getByLabelText('Назва')).toHaveValue('')
  })
})

describe('CreateTaskButton with templates', () => {
  beforeEach(() => stubMatchMedia(true))

  async function openWithTemplates(options: RenderProjectOptions = {}) {
    const rendered = await renderProject({ templates: TASK_TEMPLATES, ...options })
    const dialog = await openDialog()

    await dialog.findByLabelText('Шаблон')

    return { ...rendered, dialog }
  }

  const optionsOf = (dialog: Awaited<ReturnType<typeof openDialog>>) => {
    return [...dialog.getByLabelText('Шаблон').querySelectorAll('option')].map(
      ({ textContent }) => textContent,
    )
  }

  test('has no field «Шаблон» when the project has no templates', async () => {
    await renderProject()

    const dialog = await openDialog()

    expect(dialog.queryByLabelText('Шаблон')).toBeNull()
  })

  test('has the plain form and no field «Шаблон» when the templates fail to load', async () => {
    await renderProject({ templates: TASK_TEMPLATES, areTemplatesFailing: true })

    const dialog = await openDialog()

    expect(dialog.getByLabelText('Назва')).toBeVisible()
    expect(dialog.queryByLabelText('Шаблон')).toBeNull()
  })

  test('offers «Без шаблону» and the templates by name, with the plain form first', async () => {
    const { dialog } = await openWithTemplates()

    expect(optionsOf(dialog)).toEqual(['Без шаблону', 'Баг', 'Ідея'])
    expect(dialog.getByLabelText('Шаблон')).toHaveValue('')
    expect(dialog.queryByLabelText('Опис')).toBeNull()
    expect(dialog.queryByLabelText('Мітки')).toBeNull()
  })

  test('puts the focus on the title, so typing it does not pick a template', async () => {
    const { dialog } = await openWithTemplates()

    await waitFor(() => expect(dialog.getByLabelText('Назва')).toHaveFocus())
    expect(dialog.getByLabelText('Шаблон')).not.toHaveFocus()
  })

  test('puts the focus on the field «Шаблон» when the dialog is opened from a template', async () => {
    await renderProject({ templates: TASK_TEMPLATES })

    await screen.findByRole('button', NEW_TASK)

    act(() => useCreateTaskStore.getState().openFromTemplate())

    const dialog = within(await screen.findByRole('dialog', NEW_TASK))

    await waitFor(() => expect(dialog.getByLabelText('Шаблон')).toHaveFocus())
    expect(dialog.getByLabelText('Назва')).not.toHaveFocus()
  })

  test('fills the form with the fields of the chosen template and keeps the status', async () => {
    const { dialog } = await openWithTemplates({ hasSprints: true })

    fillField('Шаблон', BUG_TEMPLATE.id)

    expect(await dialog.findByLabelText('Опис')).toHaveValue('Кроки відтворення')
    expect(dialog.getByLabelText('Назва')).toHaveValue('')
    expect(dialog.getByLabelText('Пріоритет')).toHaveValue('high')
    expect(getField('Оцінка', dialog)).toHaveValue('1г')
    expect(dialog.getByLabelText('Поінти')).toHaveValue('3')
    expect(dialog.getByLabelText('Статус')).toHaveValue(TODO_STATUS.id)
    expect(dialog.getByRole('button', { name: 'Прибрати bug' })).toBeVisible()
    expect(dialog.getByText('Назва почнеться з «Баг:»')).toBeVisible()
    expect(dialog.getByLabelText('Назва')).toHaveAccessibleDescription(
      'Назва почнеться з «Баг:»',
    )
  })

  test('hides the points when the project has no sprints', async () => {
    const { dialog } = await openWithTemplates()

    fillField('Шаблон', BUG_TEMPLATE.id)

    await dialog.findByLabelText('Опис')

    expect(dialog.queryByLabelText('Поінти')).toBeNull()
  })

  test('says nothing about a prefix when the template has none', async () => {
    const { dialog } = await openWithTemplates()

    fillField('Шаблон', IDEA_TEMPLATE.id)

    await dialog.findByLabelText('Опис')

    expect(dialog.queryByText(/Назва почнеться з/)).toBeNull()
  })

  test('makes the task in one request to the template with the edits kept', async () => {
    const { dialog, fetchMock } = await openWithTemplates({ hasSprints: true })

    fillField('Шаблон', BUG_TEMPLATE.id)
    await dialog.findByLabelText('Опис')

    fillField('Назва', 'Login fails')
    fillField('Опис', 'Open the login page')
    fillField('Пріоритет', 'urgent')
    fillField('Оцінка', '')
    fillField('Поінти', '8')
    fireEvent.click(dialog.getByRole('button', { name: 'Прибрати bug' }))

    fireEvent.click(dialog.getByRole('combobox', { name: 'Мітки' }))
    fireEvent.click(await screen.findByRole('option', { name: /design/ }))
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await screen.findByText('Баг: Login fails')).toBeVisible()

    const posts = requestsOf(fetchMock, 'POST')

    expect(posts).toHaveLength(1)
    expect(new URL(posts[0]?.url ?? '').pathname).toMatch(
      new RegExp(`/projects/WEB/task-templates/${BUG_TEMPLATE.id}/tasks$`),
    )

    const [created] = await bodiesOf(fetchMock, 'POST')

    expect(created).toEqual({
      title: 'Login fails',
      description: 'Open the login page',
      statusId: TODO_STATUS.id,
      assigneeId: null,
      dueDate: null,
      estimateMinutes: null,
      priority: 'urgent',
      points: 8,
      labelIds: [DESIGN_LABEL.id],
    })
    await waitFor(() => expect(screen.queryByRole('dialog', NEW_TASK)).toBeNull())
  })

  test('refills the whole form when another template is chosen and loses the typed title', async () => {
    const { dialog } = await openWithTemplates()

    fillField('Шаблон', BUG_TEMPLATE.id)
    await dialog.findByLabelText('Опис')
    fillField('Назва', 'Login fails')

    fillField('Шаблон', IDEA_TEMPLATE.id)

    await waitFor(() => expect(dialog.getByLabelText('Опис')).toHaveValue(''))
    expect(dialog.getByLabelText('Назва')).toHaveValue('')
    expect(dialog.getByLabelText('Пріоритет')).toHaveValue('none')
    expect(getField('Оцінка', dialog)).toHaveValue('')
  })

  test('goes back to the plain form on «Без шаблону» and sends the plain request', async () => {
    const { dialog, fetchMock } = await openWithTemplates()

    fillField('Шаблон', BUG_TEMPLATE.id)
    await dialog.findByLabelText('Опис')

    fillField('Шаблон', '')

    await waitFor(() => expect(dialog.queryByLabelText('Опис')).toBeNull())

    fillField('Назва', 'An idea')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await screen.findByText('An idea')).toBeVisible()

    const [post] = requestsOf(fetchMock, 'POST')

    expect(new URL(post?.url ?? '').pathname).toMatch(/\/projects\/WEB\/tasks$/)
  })

  test('requires a title and sends nothing', async () => {
    const { dialog, fetchMock } = await openWithTemplates()

    fillField('Шаблон', BUG_TEMPLATE.id)
    await dialog.findByLabelText('Опис')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await dialog.findByText("Обов'язкове поле")).toBeVisible()
    expect(requestsOf(fetchMock, 'POST')).toHaveLength(0)
  })

  test('shows a label that was deleted meanwhile at the labels field', async () => {
    const { dialog, rejectLabels } = await openWithTemplates()

    fillField('Шаблон', BUG_TEMPLATE.id)
    await dialog.findByLabelText('Опис')

    rejectLabels(true)

    fillField('Назва', 'Login fails')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await dialog.findByText('Некоректне значення')).toBeVisible()
    expect(dialog.getByLabelText('Назва')).toHaveValue('Login fails')
  })

  test('leaves a label that was deleted after the form opened out of the request', async () => {
    const { dialog, fetchMock, setLabels } = await openWithTemplates()

    fillField('Шаблон', BUG_TEMPLATE.id)
    await dialog.findByLabelText('Опис')

    act(() => fakeSocket.serverConnects())
    setLabels(LABELS.filter(({ id }) => id !== BUG_LABEL.id))
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.LABEL_DELETED, {
        originId: '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b',
        projectId: PROJECT.id,
        labelId: BUG_LABEL.id,
      })
    })

    await waitFor(() =>
      expect(dialog.queryByRole('button', { name: 'Прибрати bug' })).toBeNull(),
    )

    fillField('Назва', 'Login fails')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await screen.findByText('Баг: Login fails')).toBeVisible()

    const [created] = await bodiesOf(fetchMock, 'POST')

    expect(created).toMatchObject({ labelIds: [] })
  })

  test('shows a title that is too long with the prefix at the title field', async () => {
    const { dialog } = await openWithTemplates()

    fillField('Шаблон', BUG_TEMPLATE.id)
    await dialog.findByLabelText('Опис')

    fillField('Назва', 'x'.repeat(200))
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await dialog.findByText('Занадто довге значення')).toBeVisible()
    expect(dialog.getByLabelText('Назва')).toHaveAttribute('aria-invalid', 'true')
  })

  test('shows the general error and keeps the dialog when the server fails', async () => {
    const { dialog, failTemplateSave } = await openWithTemplates()

    fillField('Шаблон', BUG_TEMPLATE.id)
    await dialog.findByLabelText('Опис')

    failTemplateSave(true)

    fillField('Назва', 'Login fails')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(dialog.getByLabelText('Назва')).toHaveValue('Login fails')
  })

  test('shows the general error for a template deleted meanwhile, falls back to «Без шаблону» and keeps what was typed', async () => {
    const { dialog, setTemplates, fetchMock } = await openWithTemplates()

    fillField('Шаблон', BUG_TEMPLATE.id)
    await dialog.findByLabelText('Опис')

    setTemplates([IDEA_TEMPLATE])

    fillField('Назва', 'Login fails')
    fillField('Пріоритет', 'urgent')
    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )

    await waitFor(() => expect(optionsOf(dialog)).toEqual(['Без шаблону', 'Ідея']))
    expect(dialog.getByLabelText('Шаблон')).toHaveValue('')
    expect(dialog.queryByLabelText('Опис')).toBeNull()
    expect(dialog.getByLabelText('Назва')).toHaveValue('Login fails')
    expect(dialog.getByLabelText('Пріоритет')).toHaveValue('urgent')
    expect(dialog.getByRole('alert')).toBeVisible()

    fireEvent.click(dialog.getByRole('button', { name: 'Створити' }))

    expect(await screen.findByText('Login fails')).toBeVisible()
    expect(requestsOf(fetchMock, 'POST').at(-1)?.url).toMatch(
      /\/projects\/WEB\/tasks$/,
    )
  })

  test('keeps the template that «З шаблону…» chose when a refetch brings the list in another order', async () => {
    const { dialog, setTemplates } = await openWithTemplates({ hasSprints: true })

    act(() => useCreateTaskStore.getState().openFromTemplate())

    await waitFor(() =>
      expect(dialog.getByLabelText('Шаблон')).toHaveValue(BUG_TEMPLATE.id),
    )

    fillField('Назва', 'Login fails')

    setTemplates([{ ...BUG_TEMPLATE, name: 'Яблуко' }, IDEA_TEMPLATE])
    await refocusWindow()

    await waitFor(() =>
      expect(optionsOf(dialog)).toEqual(['Без шаблону', 'Ідея', 'Яблуко']),
    )
    expect(dialog.getByLabelText('Шаблон')).toHaveValue(BUG_TEMPLATE.id)
    expect(dialog.getByLabelText('Назва')).toHaveValue('Login fails')
  })

  test('shows the prefix an admin changed meanwhile', async () => {
    const { dialog, setTemplates } = await openWithTemplates()

    fillField('Шаблон', BUG_TEMPLATE.id)
    await dialog.findByText('Назва почнеться з «Баг:»')

    setTemplates([{ ...BUG_TEMPLATE, titlePrefix: 'Дефект:' }, IDEA_TEMPLATE])
    await refocusWindow()

    expect(await dialog.findByText('Назва почнеться з «Дефект:»')).toBeVisible()
  })

  test('starts from the new action when the dialog is opened again before it was gone', async () => {
    const { dialog } = await openWithTemplates()

    fillField('Шаблон', IDEA_TEMPLATE.id)
    await waitFor(() =>
      expect(dialog.getByLabelText('Шаблон')).toHaveValue(IDEA_TEMPLATE.id),
    )

    act(() => useCreateTaskStore.getState().openFromTemplate())

    await waitFor(() =>
      expect(dialog.getByLabelText('Шаблон')).toHaveValue(BUG_TEMPLATE.id),
    )

    act(() => useCreateTaskStore.getState().open())

    await waitFor(() => expect(dialog.getByLabelText('Шаблон')).toHaveValue(''))
  })

  test('keeps the label chosen from the template out of the form when the project lacks it', async () => {
    const { dialog } = await openWithTemplates({
      templates: [
        {
          ...BUG_TEMPLATE,
          labelIds: [BUG_LABEL.id, 'c0000000-0000-4000-8000-0000000000ff'],
        },
      ],
    })

    fillField('Шаблон', BUG_TEMPLATE.id)
    await dialog.findByLabelText('Опис')

    expect(dialog.getAllByRole('button', { name: /^Прибрати / })).toHaveLength(1)
  })
})
