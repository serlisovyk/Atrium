import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, type Task } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  clickCloseButton,
  FOOTER_TASK,
  patchesOf,
  stubTasksApi,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const DRAFT_PREFIX =
  'atrium.draft.f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11.b0000000-0000-4000-8000-000000000001'

const LOADED_AT = FOOTER_TASK.updatedAt

const FIRST_SAVE_AT = '2026-12-08T10:00:01.000Z'

const CHANGED_AT = '2026-12-08T10:05:00.000Z'

const CHANGED_AGAIN_AT = '2026-12-08T10:09:00.000Z'

const CONFLICT = 'Задачу змінив інший учасник'

const SHOW_NEW = { name: 'Показати нову версію' }

const KEEP_MINE = { name: 'Зберегти мою версію' }

const RESTORE = { name: 'Повернути мій текст' }

const EDITOR = { name: 'Опис' }

const TASK: Task = { ...FOOTER_TASK, description: 'Before' }

const THEIRS: Task = { ...TASK, description: 'Theirs', updatedAt: CHANGED_AT }

async function renderTask(task: Task = TASK) {
  const api = stubTasksApi(WORKSPACE, [PROJECT], { tasks: [task] })

  await renderRoute(TASK_URL)

  const dialog = within(await screen.findByRole('dialog'))

  const title = await dialog.findByLabelText('Назва')

  return { ...api, dialog, title }
}

type Dialog = Awaited<ReturnType<typeof renderTask>>['dialog']

function openEditor(dialog: Dialog) {
  const section = within(dialog.getByRole('region', EDITOR))

  fireEvent.click(section.getByRole('radio', { name: 'Редагувати' }))

  return dialog.getByRole('textbox', EDITOR)
}

function type(field: HTMLElement, value: string) {
  fireEvent.change(field, { target: { value } })
}

function saveDescription(dialog: Dialog, value: string) {
  const editor = openEditor(dialog)

  type(editor, value)
  fireEvent.blur(editor)
}

function announce(task: Task) {
  act(() => fakeSocket.serverConnects())
  act(() => {
    fakeSocket.serverEmits(SOCKET_EVENT.TASK_UPDATED, {
      originId: OTHER_TAB_ID,
      projectId: PROJECT.id,
      task,
    })
  })
}

function storedDraft(field: string) {
  return localStorage.getItem(`${DRAFT_PREFIX}.${field}`) ?? ''
}

describe('TaskEditConflict', () => {
  beforeEach(() => {
    stubMatchMedia(true)
    localStorage.clear()
  })

  test('warns at the description, keeps the text and shows no toast', async () => {
    const { dialog, fetchMock, replaceTask } = await renderTask()

    replaceTask(THEIRS)
    saveDescription(dialog, 'Mine')

    expect(await dialog.findByRole('alert')).toHaveTextContent(CONFLICT)
    expect(dialog.getByText('Mine')).toBeVisible()
    expect(screen.queryByText('Не вдалося зберегти зміни')).toBeNull()
    expect(await patchesOf(fetchMock)).toEqual([
      { description: 'Mine', expectedUpdatedAt: LOADED_AT },
    ])
    await waitFor(() => expect(storedDraft('description')).toContain('Mine'))
  })

  test('saves nothing while the warning is on screen', async () => {
    const { dialog, fetchMock, replaceTask } = await renderTask()

    replaceTask(THEIRS)
    saveDescription(dialog, 'Mine')
    await dialog.findByRole('alert')

    const editor = openEditor(dialog)

    expect(editor).toHaveValue('Mine')

    type(editor, 'Mine, longer')
    fireEvent.keyDown(editor, { key: 'Enter', ctrlKey: true })
    clickCloseButton()

    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(await patchesOf(fetchMock)).toHaveLength(1)
    expect(storedDraft('description')).toContain('Mine, longer')
  })

  test('keeps the focus and the typing when the conflict arrives', async () => {
    const { dialog, holdUpdate, replaceTask } = await renderTask()

    const release = holdUpdate()

    replaceTask(THEIRS)
    saveDescription(dialog, 'Mine')

    const editor = openEditor(dialog)

    act(() => editor.focus())
    type(editor, 'Mine, still typing')
    release()

    await dialog.findByRole('alert')
    expect(editor).toHaveFocus()
    expect(editor).toHaveValue('Mine, still typing')
  })

  test('shows the new version and gives the own text back on request', async () => {
    const { dialog, fetchMock, replaceTask } = await renderTask()

    replaceTask(THEIRS)
    saveDescription(dialog, 'Mine')
    await dialog.findByRole('alert')

    fireEvent.click(dialog.getByRole('button', SHOW_NEW))

    expect(dialog.queryByRole('alert')).toBeNull()
    expect(dialog.getByText('Theirs')).toBeVisible()
    expect(
      within(dialog.getByRole('region', EDITOR)).getByRole('radio', {
        name: 'Перегляд',
      }),
    ).toHaveFocus()
    await waitFor(() => expect(storedDraft('description')).toContain('Mine'))

    fireEvent.click(dialog.getByRole('button', RESTORE))

    const editor = dialog.getByRole('textbox', EDITOR)

    expect(editor).toHaveValue('Mine')
    expect(dialog.queryByRole('button', RESTORE)).toBeNull()

    fireEvent.blur(editor)

    await waitFor(async () => expect(await patchesOf(fetchMock)).toHaveLength(2))
    expect(await patchesOf(fetchMock)).toContainEqual({
      description: 'Mine',
      expectedUpdatedAt: CHANGED_AT,
    })
  })

  test('saves the own version over the one the warning was about', async () => {
    const { dialog, fetchMock, replaceTask } = await renderTask()

    replaceTask(THEIRS)
    saveDescription(dialog, 'Mine')
    await dialog.findByRole('alert')

    await waitFor(() => expect(storedDraft('description')).toContain('Mine'))

    fireEvent.click(dialog.getByRole('button', KEEP_MINE))

    await waitFor(() => expect(storedDraft('description')).toBe(''))
    expect(dialog.queryByRole('alert')).toBeNull()
    expect(dialog.getByText('Mine')).toBeVisible()
    expect(await patchesOf(fetchMock)).toEqual([
      { description: 'Mine', expectedUpdatedAt: LOADED_AT },
      { description: 'Mine', expectedUpdatedAt: CHANGED_AT },
    ])
  })

  test('warns again when the text changed a third time', async () => {
    const { dialog, fetchMock, replaceTask } = await renderTask()

    replaceTask(THEIRS)
    saveDescription(dialog, 'Mine')
    await dialog.findByRole('alert')

    replaceTask({ ...TASK, description: 'Third', updatedAt: CHANGED_AGAIN_AT })
    fireEvent.click(dialog.getByRole('button', KEEP_MINE))

    await waitFor(async () => expect(await patchesOf(fetchMock)).toHaveLength(2))
    expect(await dialog.findByRole('alert')).toHaveTextContent(CONFLICT)

    fireEvent.click(dialog.getByRole('button', SHOW_NEW))

    expect(dialog.getByText('Third')).toBeVisible()
  })

  test('says nothing when the server already holds the same text', async () => {
    const { dialog, fetchMock, replaceTask } = await renderTask()

    replaceTask(THEIRS)
    saveDescription(dialog, 'Theirs')

    await waitFor(async () => expect(await patchesOf(fetchMock)).toHaveLength(1))
    await waitFor(() => expect(storedDraft('description')).toBe(''))
    expect(dialog.queryByRole('alert')).toBeNull()
  })

  test('warns at the title and keeps a draft of it', async () => {
    const { dialog, title, fetchMock, replaceTask } = await renderTask()

    replaceTask({ ...TASK, title: 'Their title', updatedAt: CHANGED_AT })
    act(() => title.focus())
    type(title, 'My title')
    act(() => title.blur())

    expect(await dialog.findByRole('alert')).toHaveTextContent(CONFLICT)
    expect(title).toHaveValue('My title')
    await waitFor(() => expect(storedDraft('title')).toContain('My title'))

    fireEvent.click(dialog.getByRole('button', KEEP_MINE))

    expect(title).toHaveFocus()
    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { title: 'My title', expectedUpdatedAt: LOADED_AT },
        { title: 'My title', expectedUpdatedAt: CHANGED_AT },
      ]),
    )
    await waitFor(() => expect(storedDraft('title')).toBe(''))
    expect(dialog.queryByRole('alert')).toBeNull()
  })

  test('sends two quick saves of one field one after another', async () => {
    const { dialog, fetchMock, holdUpdate } = await renderTask()

    const release = holdUpdate()

    saveDescription(dialog, 'First')
    saveDescription(dialog, 'Second')
    release()

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { description: 'First', expectedUpdatedAt: LOADED_AT },
        { description: 'Second', expectedUpdatedAt: FIRST_SAVE_AT },
      ]),
    )
    await waitFor(() => expect(storedDraft('description')).toBe(''))
    expect(dialog.queryByRole('alert')).toBeNull()
    expect(dialog.getByText('Second')).toBeVisible()
  })

  test('sends quick saves of two fields one after another', async () => {
    const { dialog, title, fetchMock, holdUpdate } = await renderTask()

    const release = holdUpdate()

    act(() => title.focus())
    type(title, 'My title')
    act(() => title.blur())
    saveDescription(dialog, 'Mine')
    release()

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { title: 'My title', expectedUpdatedAt: LOADED_AT },
        { description: 'Mine', expectedUpdatedAt: FIRST_SAVE_AT },
      ]),
    )
    expect(dialog.queryByRole('alert')).toBeNull()
  })

  test('saves the other field while one field has a conflict', async () => {
    const { dialog, title, fetchMock, holdUpdate, replaceTask } = await renderTask()

    const release = holdUpdate()

    replaceTask(THEIRS)
    saveDescription(dialog, 'Mine')
    act(() => title.focus())
    type(title, 'My title')
    release()

    await dialog.findByRole('alert')
    expect(title).toHaveValue('My title')
    expect(title).toHaveFocus()

    act(() => title.blur())

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toContainEqual({
        title: 'My title',
        expectedUpdatedAt: CHANGED_AT,
      }),
    )
    await waitFor(() => expect(storedDraft('title')).toBe(''))
    expect(dialog.getAllByRole('alert')).toHaveLength(1)
    expect(dialog.getByText('Mine')).toBeVisible()
  })

  test('shows a change in a focused title that was not edited', async () => {
    const { dialog, title, fetchMock, replaceTask } = await renderTask()

    act(() => title.focus())

    const renamed = { ...TASK, title: 'Their title', updatedAt: CHANGED_AT }

    replaceTask(renamed)
    announce(renamed)

    await waitFor(() => expect(title).toHaveValue('Their title'))
    act(() => title.blur())
    expect(dialog.queryByRole('alert')).toBeNull()
    expect(await patchesOf(fetchMock)).toEqual([])
  })

  test('shows a change in an open editor that was not edited', async () => {
    const { dialog, fetchMock, replaceTask } = await renderTask()

    const editor = openEditor(dialog)

    replaceTask(THEIRS)
    announce(THEIRS)

    await waitFor(() => expect(editor).toHaveValue('Theirs'))
    type(editor, 'Theirs and mine')
    fireEvent.blur(editor)

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { description: 'Theirs and mine', expectedUpdatedAt: CHANGED_AT },
      ]),
    )
    expect(dialog.queryByRole('alert')).toBeNull()
  })

  test('saves over a change that left the edited text alone', async () => {
    const { dialog, fetchMock, replaceTask } = await renderTask()

    const editor = openEditor(dialog)

    type(editor, 'Mine')

    const moved = { ...TASK, priority: 'low' as const, updatedAt: CHANGED_AT }

    replaceTask(moved)
    announce(moved)
    await waitFor(() =>
      expect(dialog.getByLabelText('Пріоритет')).toHaveValue('low'),
    )
    fireEvent.blur(editor)

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { description: 'Mine', expectedUpdatedAt: CHANGED_AT },
      ]),
    )
    expect(dialog.queryByRole('alert')).toBeNull()
  })

  test('warns on a change of the text that arrived while typing', async () => {
    const { dialog, fetchMock, replaceTask } = await renderTask()

    const editor = openEditor(dialog)

    type(editor, 'Mine')
    replaceTask(THEIRS)
    announce(THEIRS)
    await waitFor(() => expect(editor).toHaveValue('Mine'))
    fireEvent.blur(editor)

    expect(await dialog.findByRole('alert')).toHaveTextContent(CONFLICT)
    expect(await patchesOf(fetchMock)).toEqual([
      { description: 'Mine', expectedUpdatedAt: LOADED_AT },
    ])
  })

  test('warns when a ticked checkbox meets a changed description', async () => {
    const { dialog, replaceTask } = await renderTask({
      ...TASK,
      description: '- [ ] Step',
    })

    replaceTask(THEIRS)
    fireEvent.click(dialog.getByRole('checkbox', { name: 'Step' }))

    expect(await dialog.findByRole('alert')).toHaveTextContent(CONFLICT)
    expect(dialog.getByRole('checkbox', { name: 'Step' })).toBeChecked()
    await waitFor(() => expect(storedDraft('description')).toContain('[x]'))
  })

  test('warns when a restored draft was written against an older text', async () => {
    localStorage.setItem(
      `${DRAFT_PREFIX}.description`,
      JSON.stringify({
        text: 'Mine',
        savedAt: Date.now(),
        base: { text: 'Before', updatedAt: LOADED_AT },
      }),
    )

    const { dialog, fetchMock } = await renderTask(THEIRS)

    fireEvent.blur(dialog.getByRole('textbox', EDITOR))

    expect(await dialog.findByRole('alert')).toHaveTextContent(CONFLICT)
    expect(await patchesOf(fetchMock)).toEqual([
      { description: 'Mine', expectedUpdatedAt: LOADED_AT },
    ])
  })

  test('says in a toast that a save of a closed dialog conflicted', async () => {
    const { dialog, replaceTask } = await renderTask()

    replaceTask(THEIRS)
    type(openEditor(dialog), 'Mine')
    clickCloseButton()

    expect(
      await screen.findByText('Хтось інший змінив цю задачу, поки ви її редагували'),
    ).toBeVisible()
    expect(storedDraft('description')).toContain('Mine')
  })
})
