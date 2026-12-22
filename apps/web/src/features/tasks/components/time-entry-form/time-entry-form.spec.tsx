import { fireEvent, screen, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { fillField } from '@shared/testing/fill-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { getLocalDate } from '@shared/utils/get-local-date'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { FOOTER_TASK, TASKS, stubTasksApi } from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const ENTRIES_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks/1/time-entries'

const OWN_TASK = { ...FOOTER_TASK, assigneeId: AUTH_RESPONSE.user.id }

const ARCHIVED_TASK = { ...FOOTER_TASK, key: 'OLD-1' }

interface RenderFormOptions {
  role?: WorkspaceRole
  tasks?: typeof TASKS
  isArchived?: boolean
}

async function renderForm({
  role = 'member',
  tasks = TASKS,
  isArchived,
}: RenderFormOptions = {}) {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks: isArchived ? [ARCHIVED_TASK] : tasks,
  })

  const result = await renderRoute(
    isArchived ? '/workspaces/ada-lab/projects/OLD/tasks/1' : TASK_URL,
  )

  const dialog = within(await screen.findByRole('dialog'))

  const section = within(await dialog.findByRole('region', { name: 'Час' }))

  await section.findByText('Записів часу ще немає')

  return { ...api, ...result, dialog, section }
}

async function bodiesOf(
  fetchMock: Awaited<ReturnType<typeof renderForm>>['fetchMock'],
) {
  const bodies: unknown[] = []

  for (const [request] of fetchMock.mock.calls) {
    if (
      request.method === 'POST' &&
      new URL(request.url).pathname === ENTRIES_PATH
    ) {
      bodies.push(await request.clone().json())
    }
  }

  return bodies
}

describe('TimeEntryForm', () => {
  beforeEach(() => stubMatchMedia(true))

  afterEach(() => {
    vi.useRealTimers()
  })

  test('logs the time, shows it in the list and in the summary and empties the form', async () => {
    const { section, fetchMock } = await renderForm()

    fillField('Тривалість', '1h 30m')
    fillField('Нотатка', 'Review')
    fireEvent.click(section.getByRole('button', { name: 'Додати' }))

    const list = within(await section.findByRole('list', { name: 'Записи часу' }))

    expect(list.getByText('Review')).toBeVisible()
    expect(list.getByText('1г 30хв')).toBeVisible()
    expect(await section.findByRole('progressbar')).toHaveAttribute(
      'aria-valuenow',
      '90',
    )
    expect(section.getByLabelText('Тривалість')).toHaveValue('')
    expect(section.getByLabelText('Нотатка')).toHaveValue('')
    await expect(bodiesOf(fetchMock)).resolves.toEqual([
      { date: getLocalDate(new Date()), minutes: 90, note: 'Review' },
    ])
  })

  test('offers today as the day and takes another one', async () => {
    vi.useFakeTimers({ toFake: ['Date'] })
    vi.setSystemTime(new Date(2026, 11, 15, 12))

    const { section, fetchMock } = await renderForm()

    const dateButton = section.getByRole('combobox', { name: 'Дата' })

    expect(dateButton).toHaveTextContent('15 груд. 2026 р.')

    fillField('Тривалість', '45 хвилин')
    fireEvent.click(dateButton)
    fireEvent.click(screen.getByRole('button', { name: /, 1 грудня 2026/ }))
    fireEvent.click(section.getByRole('button', { name: 'Додати' }))

    await section.findByRole('list', { name: 'Записи часу' })
    await expect(bodiesOf(fetchMock)).resolves.toEqual([
      { date: '2026-12-01', minutes: 45, note: '' },
    ])
  })

  test.each([
    ['', "Обов'язкове поле"],
    ['abc', 'Некоректне значення'],
    ['90', 'Некоректне значення'],
    ['0m', 'Некоректне значення'],
    ['25h', 'Занадто довге значення'],
  ])('sends nothing and names the error for "%s"', async (duration, message) => {
    const { section, fetchMock } = await renderForm()

    fillField('Тривалість', duration)
    fireEvent.click(section.getByRole('button', { name: 'Додати' }))

    expect(await section.findByText(message)).toBeVisible()
    expect(countRequests(fetchMock, ENTRIES_PATH)).toBe(1)
    expect(
      section.queryByRole('list', { name: 'Записи часу' }),
    ).not.toBeInTheDocument()
  })

  test('refuses a note over 500 characters', async () => {
    const { section, fetchMock } = await renderForm()

    fillField('Тривалість', '1h')
    fillField('Нотатка', 'a'.repeat(501))
    fireEvent.click(section.getByRole('button', { name: 'Додати' }))

    expect(await section.findByText('Занадто довге значення')).toBeVisible()
    await expect(bodiesOf(fetchMock)).resolves.toEqual([])
  })

  test('says so and keeps the text when the request fails', async () => {
    const { section, failTimeEntryWrites } = await renderForm()

    failTimeEntryWrites(true)
    fillField('Тривалість', '1h')
    fireEvent.click(section.getByRole('button', { name: 'Додати' }))

    expect(await section.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(section.getByLabelText('Тривалість')).toHaveValue('1h')
  })

  test.each(['owner', 'admin', 'member'] as const)(
    'is shown to a %s',
    async (role) => {
      const { section } = await renderForm({ role })

      expect(section.getByRole('button', { name: 'Додати' })).toBeVisible()
    },
  )

  test('is shown to a guest on a task assigned to them', async () => {
    const { section } = await renderForm({
      role: 'guest',
      tasks: [OWN_TASK],
    })

    expect(section.getByRole('button', { name: 'Додати' })).toBeVisible()
  })

  test('is not shown to a guest on another task', async () => {
    const { section } = await renderForm({ role: 'guest' })

    expect(section.queryByLabelText('Тривалість')).not.toBeInTheDocument()
    expect(section.queryByRole('button', { name: 'Додати' })).not.toBeInTheDocument()
  })

  test('is not shown in an archived project, and the section stays readable', async () => {
    const { section } = await renderForm({ role: 'owner', isArchived: true })

    expect(section.getByText('Витрачено')).toBeVisible()
    expect(section.queryByLabelText('Тривалість')).not.toBeInTheDocument()
    expect(section.queryByRole('button', { name: 'Додати' })).not.toBeInTheDocument()
  })
})
