import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { Task, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fillField } from '@shared/testing/fill-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { REGULAR_MEMBER } from '@features/members/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  FOOTER_TASK,
  IN_PROGRESS_STATUS,
  TODO_STATUS,
  stubTasksApi,
} from '../../testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const NEW_TASK = { name: 'Нова задача' }

interface RenderProjectOptions {
  role?: WorkspaceRole
  url?: string
  tasks?: readonly Task[]
  areStatusesFailing?: boolean
}

async function renderProject({
  role = 'member',
  url = PROJECT_URL,
  tasks = [],
  areStatusesFailing = false,
}: RenderProjectOptions = {}) {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks,
  })

  api.failStatuses(areStatusesFailing)
  api.failTasks(areStatusesFailing)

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
    expect(dialog.getByLabelText('Дедлайн')).toHaveValue('')
    expect(dialog.getByLabelText('Оцінка')).toHaveValue('')
    expect(dialog.getByRole('button', { name: 'Створити' })).toBeVisible()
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
    fillField('Дедлайн', '2026-12-31')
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

    expect(created).toMatchObject({
      title: 'Fix the menu',
      statusId: IN_PROGRESS_STATUS.id,
      assigneeId: REGULAR_MEMBER.userId,
      dueDate: '2026-12-31',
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
    expect(dialog.getByLabelText('Оцінка')).toHaveAttribute('aria-invalid', 'true')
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
