import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { TimeEntry, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  FOOTER_TASK,
  OTHER_TIME_ENTRY,
  OWN_TIME_ENTRY,
  TASKS,
  TIME_ENTRIES,
  stubTasksApi,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const ENTRIES_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/tasks/1/time-entries'

const ARCHIVED_TASK = { ...FOOTER_TASK, key: 'OLD-1' }

const EDIT = { name: 'Редагувати запис часу' }

const DELETE = { name: 'Видалити запис часу' }

interface RenderRowsOptions {
  role?: WorkspaceRole
  isArchived?: boolean
  assigneeId?: string | null
  entries?: readonly TimeEntry[]
}

async function renderRows({
  role = 'member',
  isArchived,
  assigneeId = FOOTER_TASK.assigneeId,
  entries = TIME_ENTRIES,
}: RenderRowsOptions = {}) {
  const task = { ...(isArchived ? ARCHIVED_TASK : FOOTER_TASK), assigneeId }

  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks: isArchived ? [task] : [task, ...TASKS.slice(1)],
    timeEntries: entries,
  })

  const result = await renderRoute(
    isArchived ? '/workspaces/ada-lab/projects/OLD/tasks/1' : TASK_URL,
  )

  const dialog = within(await screen.findByRole('dialog'))

  const section = within(await dialog.findByRole('region', { name: 'Час' }))

  await section.findByRole('list', { name: 'Записи часу' })

  return { ...api, ...result, dialog, section }
}

function rowOf(text: string) {
  const row = screen.getByText(text).closest('li')

  if (!row) throw new Error(`No row for ${text}`)

  return within(row)
}

async function requestsOf(
  fetchMock: Awaited<ReturnType<typeof renderRows>>['fetchMock'],
  method: string,
) {
  const bodies: unknown[] = []

  for (const [request] of fetchMock.mock.calls) {
    const { pathname } = new URL(request.url)

    if (request.method === method && pathname.startsWith(ENTRIES_PATH)) {
      bodies.push(method === 'DELETE' ? pathname : await request.clone().json())
    }
  }

  return bodies
}

describe('A time entry', () => {
  beforeEach(() => stubMatchMedia(true))

  test('has a pencil and a bin for its author only', async () => {
    const { section } = await renderRows()

    const own = rowOf('Review of the layout')

    expect(own.getByRole('button', EDIT)).toBeVisible()
    expect(own.getByRole('button', DELETE)).toBeVisible()

    const otherRow = section.getByText('Grace').closest<HTMLElement>('li')

    if (!otherRow) throw new Error('The row of Grace is on the page')

    const other = within(otherRow)

    expect(other.queryByRole('button', EDIT)).not.toBeInTheDocument()
    expect(other.queryByRole('button', DELETE)).not.toBeInTheDocument()
  })

  test.each(['owner', 'admin'] as const)(
    'has no controls on the entry of another person for an %s',
    async (role) => {
      const { section } = await renderRows({ role, entries: [OTHER_TIME_ENTRY] })

      expect(section.queryByRole('button', EDIT)).not.toBeInTheDocument()
      expect(section.queryByRole('button', DELETE)).not.toBeInTheDocument()
    },
  )

  test('has no controls for a guest on a task that is not theirs', async () => {
    const { section } = await renderRows({ role: 'guest' })

    expect(section.queryByRole('button', EDIT)).not.toBeInTheDocument()
    expect(section.queryByRole('button', DELETE)).not.toBeInTheDocument()
  })

  test('has controls for a guest on a task assigned to them', async () => {
    const { section } = await renderRows({
      role: 'guest',
      assigneeId: AUTH_RESPONSE.user.id,
    })

    expect(section.getByRole('button', EDIT)).toBeVisible()
  })

  test('has no controls in an archived project', async () => {
    const { section } = await renderRows({
      role: 'owner',
      isArchived: true,
      entries: [OWN_TIME_ENTRY],
    })

    expect(section.queryByRole('button', EDIT)).not.toBeInTheDocument()
    expect(section.queryByRole('button', DELETE)).not.toBeInTheDocument()
  })

  test('is edited in place and the summary follows', async () => {
    const { section, fetchMock } = await renderRows()

    const own = rowOf('Review of the layout')

    fireEvent.click(own.getByRole('button', EDIT))

    expect(own.getByLabelText('Тривалість')).toHaveValue('1г 30хв')
    expect(own.getByRole('combobox', { name: 'Дата' })).toHaveTextContent(
      '10 груд. 2026 р.',
    )
    expect(own.getByLabelText('Нотатка')).toHaveValue('Review of the layout')

    fireEvent.change(own.getByLabelText('Тривалість'), { target: { value: '45m' } })
    fireEvent.click(own.getByRole('button', { name: 'Зберегти' }))

    expect(await section.findByText('45хв')).toBeVisible()
    expect(
      section.queryByRole('button', { name: 'Скасувати' }),
    ).not.toBeInTheDocument()
    await waitFor(() =>
      expect(section.getByRole('progressbar')).toHaveAttribute(
        'aria-valuenow',
        '75',
      ),
    )
    await expect(requestsOf(fetchMock, 'PATCH')).resolves.toEqual([
      { date: '2026-12-10', minutes: 45, note: 'Review of the layout' },
    ])
  })

  test('keeps its values when the edit is cancelled', async () => {
    const { fetchMock } = await renderRows()

    const own = rowOf('Review of the layout')

    fireEvent.click(own.getByRole('button', EDIT))
    fireEvent.change(own.getByLabelText('Тривалість'), { target: { value: '5m' } })
    fireEvent.click(own.getByRole('button', { name: 'Скасувати' }))

    expect(own.getByText('1г 30хв')).toBeVisible()
    expect(own.queryByLabelText('Тривалість')).not.toBeInTheDocument()
    await expect(requestsOf(fetchMock, 'PATCH')).resolves.toEqual([])
  })

  test('moves the focus to the duration when the edit opens', async () => {
    await renderRows()

    const own = rowOf('Review of the layout')

    fireEvent.click(own.getByRole('button', EDIT))

    expect(own.getByLabelText('Тривалість')).toHaveFocus()
  })

  test('returns the focus to the pencil when the edit is cancelled', async () => {
    await renderRows()

    const own = rowOf('Review of the layout')

    fireEvent.click(own.getByRole('button', EDIT))
    fireEvent.click(own.getByRole('button', { name: 'Скасувати' }))

    expect(own.getByRole('button', EDIT)).toHaveFocus()
  })

  test('returns the focus to the pencil when the edit is saved', async () => {
    const { section } = await renderRows()

    const own = rowOf('Review of the layout')

    fireEvent.click(own.getByRole('button', EDIT))
    fireEvent.change(own.getByLabelText('Тривалість'), { target: { value: '45m' } })
    fireEvent.click(own.getByRole('button', { name: 'Зберегти' }))

    await section.findByText('45хв')
    expect(own.getByRole('button', EDIT)).toHaveFocus()
  })

  test('cancels only the edit on Escape and keeps the task dialog open', async () => {
    await renderRows()

    const own = rowOf('Review of the layout')

    fireEvent.click(own.getByRole('button', EDIT))

    const isLeftToBrowser = fireEvent.keyDown(own.getByLabelText('Тривалість'), {
      key: 'Escape',
    })

    expect(isLeftToBrowser).toBe(false)
    expect(own.queryByLabelText('Тривалість')).not.toBeInTheDocument()
    expect(own.getByRole('button', EDIT)).toHaveFocus()
    expect(screen.getByRole('dialog')).toBeVisible()
  })

  test('names the error of a duration that does not parse', async () => {
    const { section } = await renderRows()

    const own = rowOf('Review of the layout')

    fireEvent.click(own.getByRole('button', EDIT))
    fireEvent.change(own.getByLabelText('Тривалість'), { target: { value: 'abc' } })
    fireEvent.click(own.getByRole('button', { name: 'Зберегти' }))

    expect(await section.findByText('Некоректне значення')).toBeVisible()
  })

  test('is deleted after a confirmation', async () => {
    const { section, fetchMock } = await renderRows()

    fireEvent.click(rowOf('Review of the layout').getByRole('button', DELETE))
    fireEvent.click(
      within(
        await screen.findByRole('dialog', { name: 'Видалити запис часу?' }),
      ).getByRole('button', { name: 'Видалити' }),
    )

    await waitFor(() =>
      expect(section.queryByText('Review of the layout')).not.toBeInTheDocument(),
    )
    await waitFor(() =>
      expect(section.getByRole('progressbar')).toHaveAttribute(
        'aria-valuenow',
        '30',
      ),
    )
    await expect(requestsOf(fetchMock, 'DELETE')).resolves.toEqual([
      `${ENTRIES_PATH}/${OWN_TIME_ENTRY.id}`,
    ])
  })

  test('is kept when the confirmation is cancelled', async () => {
    const { section, fetchMock } = await renderRows()

    fireEvent.click(rowOf('Review of the layout').getByRole('button', DELETE))
    fireEvent.click(
      within(
        await screen.findByRole('dialog', { name: 'Видалити запис часу?' }),
      ).getByRole('button', { name: 'Скасувати' }),
    )

    await waitFor(() =>
      expect(
        screen.queryByRole('dialog', { name: 'Видалити запис часу?' }),
      ).not.toBeInTheDocument(),
    )
    expect(section.getByText('Review of the layout')).toBeVisible()
    await expect(requestsOf(fetchMock, 'DELETE')).resolves.toEqual([])
  })

  test('says so when the deletion fails', async () => {
    const { section, failTimeEntryWrites } = await renderRows()

    failTimeEntryWrites(true)
    fireEvent.click(rowOf('Review of the layout').getByRole('button', DELETE))
    fireEvent.click(
      within(
        await screen.findByRole('dialog', { name: 'Видалити запис часу?' }),
      ).getByRole('button', { name: 'Видалити' }),
    )

    expect(await section.findByText('Не вдалося видалити запис часу')).toBeVisible()
    expect(section.getByText('Review of the layout')).toBeVisible()
  })
})
