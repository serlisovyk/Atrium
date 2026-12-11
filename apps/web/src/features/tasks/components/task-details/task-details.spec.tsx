import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { Task, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fillField } from '@shared/testing/fill-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import {
  GUEST_MEMBER,
  OWNER_MEMBER,
  REGULAR_MEMBER,
} from '@features/members/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import {
  SPRINTS,
  SECOND_SPRINT,
  ACTIVE_SPRINT,
  COMPLETED_SPRINT,
  stubSprintsApi,
} from '@features/sprints/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  DONE_STATUS,
  FOOTER_TASK,
  IN_PROGRESS_STATUS,
  SUBTASK,
  TASKS,
  stubTasksApi,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const SAVE = { name: 'Зберегти' }

interface RenderTaskOptions {
  role?: WorkspaceRole
  url?: string
  tasks?: readonly Task[]
}

async function renderTask({
  role = 'member',
  url = TASK_URL,
  tasks = TASKS,
}: RenderTaskOptions = {}) {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    tasks,
  })

  const result = await renderRoute(url)

  const dialog = within(await screen.findByRole('dialog'))

  await dialog.findByLabelText('Назва')

  return { ...api, ...result, dialog }
}

type RenderedTask = Awaited<ReturnType<typeof renderTask>>

type FetchMock = RenderedTask['fetchMock']

type Dialog = RenderedTask['dialog']

async function patchesOf(fetchMock: FetchMock) {
  const bodies: unknown[] = []

  for (const [request] of fetchMock.mock.calls) {
    if (request.method === 'PATCH') bodies.push(await request.clone().json())
  }

  return bodies
}

function descriptionPreview(dialog: Dialog) {
  const form = dialog
    .getByLabelText('Опис', { selector: 'textarea' })
    .closest('form')

  if (!form) throw new Error('No task form')

  return within(form).getByRole('radio', { name: 'Перегляд' })
}

const SPRINT_PROJECT = { ...PROJECT, sprintsEnabled: true }

async function renderSprintTask(tasks: readonly Task[], url = TASK_URL) {
  const api = stubSprintsApi(WORKSPACE, [SPRINT_PROJECT], {
    tasks,
    sprints: [...SPRINTS, ACTIVE_SPRINT, COMPLETED_SPRINT],
  })

  const result = await renderRoute(url)

  const dialog = within(await screen.findByRole('dialog'))

  await dialog.findByLabelText('Назва')

  return { ...api, ...result, dialog }
}

describe('TaskDetails', () => {
  beforeEach(() => stubMatchMedia(true))

  describe('with sprints', () => {
    test('offers the backlog and the planned and the active sprints', async () => {
      const { dialog } = await renderSprintTask(TASKS)

      const select = await dialog.findByLabelText('Спринт')

      expect(select).toHaveValue('')
      expect(
        [...select.querySelectorAll('option')].map(({ textContent }) => textContent),
      ).toEqual(['Беклог', 'Sprint 1', 'Sprint 2', 'Sprint 3'])
    })

    test('shows the sprint the task is in, a completed one too', async () => {
      const { dialog } = await renderSprintTask([
        { ...FOOTER_TASK, sprintId: COMPLETED_SPRINT.id },
      ])

      const select = await dialog.findByLabelText('Спринт')

      expect(select).toHaveValue(COMPLETED_SPRINT.id)
      expect(select).toHaveDisplayValue('Sprint 4')
    })

    test('moves the task to a sprint and back to the backlog', async () => {
      const { dialog, fetchMock } = await renderSprintTask(TASKS)

      await dialog.findByLabelText('Спринт')

      fillField('Спринт', SECOND_SPRINT.id)
      fireEvent.click(dialog.getByRole('button', SAVE))

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ sprintId: SECOND_SPRINT.id }]),
      )

      fillField('Спринт', '')
      fireEvent.click(dialog.getByRole('button', SAVE))

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([
          { sprintId: SECOND_SPRINT.id },
          { sprintId: null },
        ]),
      )
    })

    test('has no sprint field for a subtask', async () => {
      const { dialog } = await renderSprintTask(
        [FOOTER_TASK, SUBTASK],
        '/workspaces/ada-lab/projects/WEB/tasks/5',
      )

      expect(dialog.getByLabelText('Пріоритет')).toBeVisible()
      expect(dialog.queryByLabelText('Спринт')).toBeNull()
    })

    test('disables the sprint for a guest', async () => {
      stubSprintsApi({ ...WORKSPACE, role: 'guest' }, [SPRINT_PROJECT], {
        tasks: [{ ...FOOTER_TASK, assigneeId: OWNER_MEMBER.userId }],
      })

      await renderRoute(TASK_URL)

      const dialog = within(await screen.findByRole('dialog'))

      expect(await dialog.findByLabelText('Спринт')).toBeDisabled()
    })
  })

  test('has no sprint field in a project without sprints', async () => {
    const { dialog } = await renderTask()

    expect(dialog.getByLabelText('Пріоритет')).toBeVisible()
    expect(dialog.queryByLabelText('Спринт')).toBeNull()
  })

  test('shows every field of the task', async () => {
    const { dialog } = await renderTask({
      tasks: [{ ...FOOTER_TASK, description: 'Footer **notes**' }],
    })

    expect(dialog.getByLabelText('Назва')).toHaveValue('Draw the footer')
    expect(dialog.getByLabelText('Опис', { selector: 'textarea' })).toHaveValue(
      'Footer **notes**',
    )
    expect(dialog.getByLabelText('Статус')).toHaveValue(FOOTER_TASK.statusId)
    expect(dialog.getByLabelText('Виконавець')).toHaveValue(REGULAR_MEMBER.userId)
    expect(dialog.getByLabelText('Пріоритет')).toHaveValue('high')
    expect(dialog.getByLabelText('Дедлайн')).toHaveValue('2026-12-31')
    expect(dialog.getByLabelText('Оцінка')).toHaveValue('1г 30хв')
  })

  test('offers the points of the scale and shows the current one', async () => {
    const { dialog } = await renderTask({ tasks: [{ ...FOOTER_TASK, points: 5 }] })

    const select = dialog.getByLabelText('Поінти')

    expect(select).toHaveValue('5')
    expect(
      [...select.querySelectorAll('option')].map(({ textContent }) => textContent),
    ).toEqual(['Без поінтів', '1', '2', '3', '5', '8', '13'])
  })

  test('saves the points and clears them', async () => {
    const { dialog, fetchMock } = await renderTask()

    fillField('Поінти', '8')
    fireEvent.click(dialog.getByRole('button', SAVE))

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([{ points: 8 }]),
    )

    fillField('Поінти', '')
    fireEvent.click(dialog.getByRole('button', SAVE))

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([{ points: 8 }, { points: null }]),
    )
  })

  test('has no points field for a subtask', async () => {
    const { dialog } = await renderTask({
      url: '/workspaces/ada-lab/projects/WEB/tasks/5',
      tasks: [FOOTER_TASK, SUBTASK],
    })

    expect(dialog.getByLabelText('Пріоритет')).toBeVisible()
    expect(dialog.queryByLabelText('Поінти')).toBeNull()
  })

  test('offers the members who are not guests as assignees', async () => {
    const { dialog } = await renderTask()

    const options = [
      ...dialog.getByLabelText('Виконавець').querySelectorAll('option'),
    ].map(({ textContent }) => textContent)

    expect(options).toEqual(['Не призначено', 'Ada', 'Grace', 'Alan', 'Linus'])
  })

  test('shows a guest who is the assignee, without offering other guests', async () => {
    const { dialog } = await renderTask({
      tasks: [{ ...FOOTER_TASK, assigneeId: GUEST_MEMBER.userId }],
    })

    const select = dialog.getByLabelText('Виконавець')

    expect(select).toHaveValue(GUEST_MEMBER.userId)
    expect(select).toHaveDisplayValue('Margaret')
    expect(
      [...select.querySelectorAll('option')].map(({ textContent }) => textContent),
    ).toEqual(['Не призначено', 'Ada', 'Grace', 'Alan', 'Linus', 'Margaret'])
  })

  test('saves the title and shows it in the list behind', async () => {
    const { dialog, fetchMock } = await renderTask()

    fillField('Назва', ' Draw the new footer ')
    fireEvent.click(dialog.getByRole('button', SAVE))

    expect(
      await screen.findByText('Draw the new footer', { selector: 'p a' }),
    ).toBeVisible()
    expect(await patchesOf(fetchMock)).toEqual([{ title: 'Draw the new footer' }])
  })

  test('keeps the focus on the save button after a save', async () => {
    const { dialog, fetchMock } = await renderTask()

    const save = dialog.getByRole('button', SAVE)

    fillField('Назва', 'Draw the new footer')
    save.focus()
    fireEvent.click(save)

    await screen.findByText('Draw the new footer', { selector: 'p a' })

    expect(await patchesOf(fetchMock)).toEqual([{ title: 'Draw the new footer' }])
    await waitFor(() => expect(save).not.toBeDisabled())

    expect(save).toBeInTheDocument()
    expect(save).toHaveFocus()
  })

  test('sends only the fields that changed', async () => {
    const { dialog, fetchMock } = await renderTask()

    fillField('Статус', IN_PROGRESS_STATUS.id)
    fillField('Виконавець', OWNER_MEMBER.userId)
    fillField('Пріоритет', 'urgent')
    fillField('Дедлайн', '2027-01-15')
    fillField('Оцінка', '2h')
    fireEvent.click(dialog.getByRole('button', SAVE))

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        {
          statusId: IN_PROGRESS_STATUS.id,
          assigneeId: OWNER_MEMBER.userId,
          priority: 'urgent',
          dueDate: '2027-01-15',
          estimateMinutes: 120,
        },
      ]),
    )
  })

  test('clears the assignee, the deadline and the estimate', async () => {
    const { dialog, fetchMock } = await renderTask()

    fillField('Виконавець', '')
    fillField('Дедлайн', '')
    fillField('Оцінка', '')
    fireEvent.click(dialog.getByRole('button', SAVE))

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { assigneeId: null, dueDate: null, estimateMinutes: null },
      ]),
    )
  })

  test('moves the task to the group of its new status', async () => {
    const { dialog } = await renderTask()

    fillField('Статус', DONE_STATUS.id)
    fireEvent.click(dialog.getByRole('button', SAVE))

    const heading = await screen.findByRole('heading', { level: 2, name: 'Done' })

    const group = heading.closest('section')

    if (!group) throw new Error('No group')

    expect(await within(group).findByText('Draw the footer')).toBeVisible()
  })

  test('sends nothing when nothing changed', async () => {
    const { dialog, fetchMock } = await renderTask()

    fireEvent.click(dialog.getByRole('button', SAVE))

    await waitFor(() => expect(dialog.getByRole('button', SAVE)).toBeEnabled())
    expect(await patchesOf(fetchMock)).toEqual([])
  })

  test('refuses an estimate that is not a multiple of 15 minutes and sends nothing', async () => {
    const { dialog, fetchMock } = await renderTask()

    fillField('Оцінка', '1h 10m')
    fireEvent.click(dialog.getByRole('button', SAVE))

    expect(await dialog.findByText('Крок — 15 хвилин')).toBeVisible()
    expect(await patchesOf(fetchMock)).toEqual([])
  })

  test('requires a title', async () => {
    const { dialog, fetchMock } = await renderTask()

    fillField('Назва', '  ')
    fireEvent.click(dialog.getByRole('button', SAVE))

    expect(await dialog.findByText("Обов'язкове поле")).toBeVisible()
    expect(await patchesOf(fetchMock)).toEqual([])
  })

  test('saves the description and previews it as markdown', async () => {
    const { dialog, fetchMock } = await renderTask()

    fillField('Опис', '# Plan\n\n- one\n- two')
    fireEvent.click(descriptionPreview(dialog))

    expect(dialog.getByRole('heading', { level: 1, name: 'Plan' })).toBeVisible()
    expect(dialog.getAllByRole('listitem')).toHaveLength(2)

    fireEvent.click(dialog.getByRole('button', SAVE))

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { description: '# Plan\n\n- one\n- two' },
      ]),
    )
  })

  test('shows a script and raw html of the description as text', async () => {
    const { dialog } = await renderTask({
      tasks: [
        {
          ...FOOTER_TASK,
          description: '<script>window.hacked = 1</script> <b>x</b>',
        },
      ],
    })

    fireEvent.click(descriptionPreview(dialog))

    expect(
      dialog.getByText('<script>window.hacked = 1</script> <b>x</b>'),
    ).toBeVisible()
    expect(document.querySelector('script')).toBeNull()
    expect(dialog.queryByText('x', { selector: 'b' })).toBeNull()
  })

  test('shows the general error and keeps what was typed when the server fails', async () => {
    const { dialog, failUpdate } = await renderTask()

    failUpdate(true)
    fillField('Назва', 'Another title')
    fireEvent.click(dialog.getByRole('button', SAVE))

    expect(await dialog.findByRole('alert')).toHaveTextContent(
      'Щось пішло не так. Спробуйте ще раз',
    )
    expect(dialog.getByLabelText('Назва')).toHaveValue('Another title')
  })

  describe('as a guest', () => {
    const OWN_TASK = { ...FOOTER_TASK, assigneeId: OWNER_MEMBER.userId }

    test('changes only the status of a task assigned to them', async () => {
      const { dialog, fetchMock } = await renderTask({
        role: 'guest',
        tasks: [OWN_TASK],
      })

      for (const label of [
        'Назва',
        'Виконавець',
        'Пріоритет',
        'Поінти',
        'Дедлайн',
        'Оцінка',
      ]) {
        expect(dialog.getByLabelText(label)).toBeDisabled()
      }

      expect(dialog.getByLabelText('Опис', { selector: 'textarea' })).toBeDisabled()
      expect(dialog.getByLabelText('Статус')).toBeEnabled()

      fillField('Статус', DONE_STATUS.id)
      fireEvent.click(dialog.getByRole('button', SAVE))

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ statusId: DONE_STATUS.id }]),
      )
    })

    test('cannot change a task assigned to somebody else', async () => {
      const { dialog } = await renderTask({ role: 'guest', tasks: [FOOTER_TASK] })

      expect(dialog.getByLabelText('Статус')).toBeDisabled()
      expect(dialog.queryByRole('button', SAVE)).toBeNull()
    })
  })

  test('is read-only in an archived project', async () => {
    const { dialog } = await renderTask({
      role: 'owner',
      url: '/workspaces/ada-lab/projects/OLD/tasks/1',
      tasks: [{ ...FOOTER_TASK, key: 'OLD-1' }],
    })

    for (const label of [
      'Назва',
      'Статус',
      'Виконавець',
      'Пріоритет',
      'Дедлайн',
      'Оцінка',
    ]) {
      expect(dialog.getByLabelText(label)).toBeDisabled()
    }

    expect(dialog.queryByRole('button', SAVE)).toBeNull()
  })
})
