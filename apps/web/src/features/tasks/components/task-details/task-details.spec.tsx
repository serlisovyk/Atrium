import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, type Task, type WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { fillField } from '@shared/testing/fill-field'
import { getField } from '@shared/testing/get-field'
import { pickDate } from '@shared/testing/pick-date'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import {
  GUEST_MEMBER,
  OWNER_MEMBER,
  REGULAR_MEMBER,
} from '@features/members/testing'
import { getLocalDate } from '@shared/utils/get-local-date'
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
  clickCloseButton,
  DONE_STATUS,
  FOOTER_TASK,
  IN_PROGRESS_STATUS,
  SUBTASK,
  TASKS,
  patchesOf,
  stubTasksApi,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const SAVE = { name: 'Зберегти' }

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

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

function blurField(label: string) {
  fireEvent.blur(getField(label))
}

function emitForeignUpdate(task: Task) {
  act(() => fakeSocket.serverConnects())
  act(() => {
    fakeSocket.serverEmits(SOCKET_EVENT.TASK_UPDATED, {
      originId: OTHER_TAB_ID,
      projectId: PROJECT.id,
      task,
    })
  })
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

    test('moves the task to a sprint and back to the backlog at once', async () => {
      const { dialog, fetchMock } = await renderSprintTask(TASKS)

      await dialog.findByLabelText('Спринт')

      fillField('Спринт', SECOND_SPRINT.id)

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ sprintId: SECOND_SPRINT.id }]),
      )

      fillField('Спринт', '')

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

  describe('layout', () => {
    test('puts the properties, the labels, the time and the delete button in the side panel', async () => {
      const { dialog } = await renderTask({
        role: 'owner',
        tasks: [FOOTER_TASK, SUBTASK],
      })

      const panel = within(dialog.getByRole('region', { name: 'Властивості' }))

      for (const label of [
        'Статус',
        'Виконавець',
        'Пріоритет',
        'Дедлайн',
        'Оцінка',
      ]) {
        expect(getField(label, panel)).toBeVisible()
      }

      expect(panel.getByText('Мітки')).toBeVisible()
      expect(await panel.findByRole('region', { name: 'Час' })).toBeVisible()
      expect(panel.getByRole('button', { name: 'Видалити задачу' })).toBeVisible()
    })

    test('keeps the title, the description, the subtasks and the activity outside it', async () => {
      const { dialog } = await renderTask()

      const panel = dialog.getByRole('region', { name: 'Властивості' })

      const outside = [
        dialog.getByLabelText('Назва'),
        dialog.getByRole('region', { name: 'Опис' }),
        dialog.getByRole('region', { name: 'Підзадачі' }),
        await dialog.findByRole('region', { name: 'Активність' }),
      ]

      for (const element of outside) expect(panel).not.toContainElement(element)
    })

    test('lists them in the order of a phone: title, properties, description, subtasks, activity', async () => {
      const { dialog } = await renderTask()

      const ordered = [
        dialog.getByLabelText('Назва'),
        dialog.getByRole('region', { name: 'Властивості' }),
        dialog.getByRole('region', { name: 'Опис' }),
        dialog.getByRole('region', { name: 'Підзадачі' }),
        await dialog.findByRole('region', { name: 'Активність' }),
      ]

      const follows = ordered.slice(1).map((element, index) => {
        const previous = ordered[index]

        return previous?.compareDocumentPosition(element)
      })

      for (const position of follows) {
        expect(position).toBe(Node.DOCUMENT_POSITION_FOLLOWING)
      }
    })

    test('has no subtasks section for a subtask', async () => {
      const { dialog } = await renderTask({
        url: '/workspaces/ada-lab/projects/WEB/tasks/5',
        tasks: [FOOTER_TASK, SUBTASK],
      })

      expect(dialog.queryByRole('region', { name: 'Підзадачі' })).toBeNull()
    })

    test('has no delete button for a guest', async () => {
      const { dialog } = await renderTask({ role: 'guest' })

      expect(dialog.queryByRole('button', { name: 'Видалити задачу' })).toBeNull()
    })
  })

  test('has no save button but the star of the header', async () => {
    const { dialog } = await renderTask()

    const buttons = dialog.queryAllByRole('button', SAVE)

    expect(buttons).toHaveLength(1)
    expect(buttons[0]).toHaveAttribute('aria-pressed', 'false')
  })

  test('shows every field of the task', async () => {
    const { dialog } = await renderTask({
      tasks: [{ ...FOOTER_TASK, description: 'Footer **notes**' }],
    })

    expect(dialog.getByLabelText('Назва')).toHaveValue('Draw the footer')
    expect(dialog.getByText('notes', { selector: 'strong' })).toBeVisible()
    expect(dialog.getByLabelText('Статус')).toHaveValue(FOOTER_TASK.statusId)
    expect(dialog.getByLabelText('Виконавець')).toHaveValue(REGULAR_MEMBER.userId)
    expect(dialog.getByLabelText('Пріоритет')).toHaveValue('high')
    expect(dialog.getByRole('combobox', { name: 'Дедлайн' })).toHaveTextContent(
      '31 груд. 2026 р.',
    )
    expect(getField('Оцінка', dialog)).toHaveValue('1г 30хв')
  })

  test('offers the points of the scale and shows the current one', async () => {
    const { dialog } = await renderTask({ tasks: [{ ...FOOTER_TASK, points: 5 }] })

    const select = dialog.getByLabelText('Поінти')

    expect(select).toHaveValue('5')
    expect(
      [...select.querySelectorAll('option')].map(({ textContent }) => textContent),
    ).toEqual(['Без поінтів', '1', '2', '3', '5', '8', '13'])
  })

  test('saves the points and clears them at once', async () => {
    const { fetchMock } = await renderTask()

    fillField('Поінти', '8')

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([{ points: 8 }]),
    )

    fillField('Поінти', '')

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

  describe('a select property', () => {
    test.each([
      ['Статус', IN_PROGRESS_STATUS.id, { statusId: IN_PROGRESS_STATUS.id }],
      ['Виконавець', OWNER_MEMBER.userId, { assigneeId: OWNER_MEMBER.userId }],
      ['Виконавець', '', { assigneeId: null }],
      ['Пріоритет', 'urgent', { priority: 'urgent' }],
      ['Поінти', '3', { points: 3 }],
    ])('sends one PATCH with one field for %s', async (label, value, body) => {
      const { fetchMock } = await renderTask()

      fillField(label, value)

      await waitFor(async () => expect(await patchesOf(fetchMock)).toEqual([body]))
    })

    test('shows the new value before the server answers', async () => {
      const { dialog, holdUpdate, fetchMock } = await renderTask()

      const release = holdUpdate()

      fillField('Пріоритет', 'urgent')

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ priority: 'urgent' }]),
      )

      expect(dialog.getByLabelText('Пріоритет')).toHaveValue('urgent')

      release()
    })

    test('goes back to the old value and shows a toast when the server fails', async () => {
      const { dialog, failUpdate } = await renderTask()

      failUpdate(true)
      fillField('Пріоритет', 'urgent')

      expect(await screen.findByText('Не вдалося зберегти зміни')).toBeVisible()
      await waitFor(() =>
        expect(dialog.getByLabelText('Пріоритет')).toHaveValue('high'),
      )
    })

    test('moves the task to the group of its new status', async () => {
      await renderTask()

      fillField('Статус', DONE_STATUS.id)

      const heading = await screen.findByRole('heading', { level: 2, name: 'Done' })

      const group = heading.closest('section')

      if (!group) throw new Error('No group')

      expect(await within(group).findByText('Draw the footer')).toBeVisible()
    })

    test('keeps the value while it has the focus and shows the server one after', async () => {
      const { dialog, replaceTask } = await renderTask()

      const select = dialog.getByLabelText('Пріоритет')

      act(() => select.focus())

      const foreign = { ...FOOTER_TASK, title: 'Renamed', priority: 'low' } as const

      replaceTask(foreign)
      emitForeignUpdate(foreign)

      await screen.findByText('Renamed', { selector: 'p a' })

      expect(select).toHaveValue('high')

      act(() => select.blur())

      await waitFor(() => expect(select).toHaveValue('low'))
    })

    test('shows a foreign change of an unfocused field at once', async () => {
      const { dialog, replaceTask } = await renderTask()

      const foreign = { ...FOOTER_TASK, priority: 'low' } as const

      replaceTask(foreign)
      emitForeignUpdate(foreign)

      await waitFor(() =>
        expect(dialog.getByLabelText('Пріоритет')).toHaveValue('low'),
      )
    })
  })

  describe('the deadline and the estimate', () => {
    function tomorrow() {
      const day = new Date()

      day.setDate(day.getDate() + 1)

      return getLocalDate(day)
    }

    test('save a picked day at once, without leaving the field', async () => {
      const { fetchMock } = await renderTask()

      pickDate('Дедлайн', 'Завтра')

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ dueDate: tomorrow() }]),
      )
    })

    test('clear the day at once', async () => {
      const { fetchMock } = await renderTask()

      pickDate('Дедлайн', 'Очистити')

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ dueDate: null }]),
      )
    })

    test('offer the ready estimates on focus', async () => {
      const { dialog } = await renderTask()

      act(() => getField('Оцінка', dialog).focus())

      const list = within(
        dialog.getByRole('listbox', { name: 'Оцінка', hidden: true }),
      )

      expect(
        list
          .getAllByRole('option', { hidden: true })
          .map(({ textContent }) => textContent),
      ).toEqual(['15хв', '30хв', '1г', '2г', '3г', '4г', '6г', '8г'])
    })

    test('save a ready estimate at once as minutes', async () => {
      const { dialog, fetchMock } = await renderTask()

      act(() => getField('Оцінка', dialog).focus())
      fireEvent.click(dialog.getByRole('option', { name: '2г', hidden: true }))

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ estimateMinutes: 120 }]),
      )
      expect(getField('Оцінка', dialog)).toHaveValue('2г')
    })

    test('save an own estimate when the focus leaves', async () => {
      const { fetchMock } = await renderTask()

      fillField('Оцінка', '1г 45хв')

      expect(await patchesOf(fetchMock)).toEqual([])

      blurField('Оцінка')

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ estimateMinutes: 105 }]),
      )
    })

    test('save an own estimate on Enter', async () => {
      const { dialog, fetchMock } = await renderTask()

      const estimate = getField('Оцінка', dialog)

      act(() => estimate.focus())
      fillField('Оцінка', '45m')
      fireEvent.keyDown(estimate, { key: 'Enter' })

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ estimateMinutes: 45 }]),
      )
    })

    test('clear the estimate', async () => {
      const { fetchMock } = await renderTask()

      fillField('Оцінка', '')
      blurField('Оцінка')

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ estimateMinutes: null }]),
      )
    })

    test('send nothing when the estimate did not change', async () => {
      const { dialog, fetchMock } = await renderTask()

      const estimate = getField('Оцінка', dialog)

      act(() => estimate.focus())
      act(() => estimate.blur())

      await waitFor(() => expect(estimate).toHaveValue('1г 30хв'))
      expect(await patchesOf(fetchMock)).toEqual([])
    })

    test('refuse an estimate that is not a multiple of 15 minutes and keep the text', async () => {
      const { dialog, fetchMock } = await renderTask()

      fillField('Оцінка', '1h 10m')
      blurField('Оцінка')

      expect(await dialog.findByText('Крок — 15 хвилин')).toBeVisible()
      expect(getField('Оцінка', dialog)).toHaveValue('1h 10m')
      expect(await patchesOf(fetchMock)).toEqual([])
    })

    test('has no long hint under the estimate', async () => {
      const { dialog } = await renderTask()

      expect(dialog.queryByText(/Наприклад/)).toBeNull()
    })

    test('drop the edit on Escape without closing the dialog', async () => {
      const { dialog, fetchMock } = await renderTask()

      const estimate = getField('Оцінка', dialog)

      act(() => estimate.focus())
      fillField('Оцінка', '2h')
      fireEvent.keyDown(estimate, { key: 'Escape' })
      fireEvent.keyDown(estimate, { key: 'Escape' })

      expect(estimate).toHaveValue('1г 30хв')

      act(() => estimate.blur())

      expect(await patchesOf(fetchMock)).toEqual([])
    })

    test('save the unsaved estimate when the dialog closes', async () => {
      const { fetchMock } = await renderTask()

      fillField('Оцінка', '3h')
      clickCloseButton()

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ estimateMinutes: 180 }]),
      )
    })
  })

  describe('as a guest', () => {
    const OWN_TASK = { ...FOOTER_TASK, assigneeId: OWNER_MEMBER.userId }

    test('changes only the status of a task assigned to them', async () => {
      const { dialog, fetchMock } = await renderTask({
        role: 'guest',
        tasks: [OWN_TASK],
      })

      for (const label of [
        'Виконавець',
        'Пріоритет',
        'Поінти',
        'Дедлайн',
        'Оцінка',
      ]) {
        expect(getField(label, dialog)).toBeDisabled()
      }

      expect(dialog.getByLabelText('Назва')).toHaveAttribute('readonly')
      expect(
        within(dialog.getByRole('region', { name: 'Опис' })).queryByRole('radio'),
      ).toBeNull()
      expect(dialog.getByLabelText('Статус')).toBeEnabled()

      fillField('Статус', DONE_STATUS.id)

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([{ statusId: DONE_STATUS.id }]),
      )
    })

    test('cannot change a task assigned to somebody else', async () => {
      const { dialog } = await renderTask({ role: 'guest', tasks: [FOOTER_TASK] })

      expect(dialog.getByLabelText('Статус')).toBeDisabled()
    })
  })

  test('is read-only in an archived project', async () => {
    const { dialog } = await renderTask({
      role: 'owner',
      url: '/workspaces/ada-lab/projects/OLD/tasks/1',
      tasks: [{ ...FOOTER_TASK, key: 'OLD-1' }],
    })

    for (const label of ['Статус', 'Виконавець', 'Пріоритет', 'Дедлайн', 'Оцінка']) {
      expect(getField(label, dialog)).toBeDisabled()
    }

    expect(dialog.getByLabelText('Назва')).toHaveAttribute('readonly')
    expect(
      within(dialog.getByRole('region', { name: 'Опис' })).queryByRole('radio'),
    ).toBeNull()
  })
})
