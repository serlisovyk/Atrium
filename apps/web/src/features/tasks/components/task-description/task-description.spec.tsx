import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import type { Task, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  clickCloseButton,
  FOOTER_TASK,
  patchesOf,
  stubTasksApi,
} from '../../testing'
import { z } from 'zod'

const draftSchema = z.object({ text: z.string() })

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const EDIT = { name: 'Редагувати' }

const VIEW = { name: 'Перегляд' }

const EDITOR = { name: 'Опис' }

type Dialog = ReturnType<typeof within>

async function renderTask(task: Task = FOOTER_TASK, role: WorkspaceRole = 'member') {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT], { tasks: [task] })

  const { router } = await renderRoute(TASK_URL)

  const dialog = within(await screen.findByRole('dialog'))

  await dialog.findByLabelText('Назва')

  return { ...api, router, dialog }
}

function section(dialog: Dialog) {
  return within(dialog.getByRole('region', EDITOR))
}

function openEditor(dialog: Dialog) {
  fireEvent.click(section(dialog).getByRole('radio', EDIT))

  return dialog.getByRole('textbox', EDITOR)
}

function typeDescription(editor: HTMLElement, value: string) {
  fireEvent.change(editor, { target: { value } })
}

function checkboxAt(dialog: Dialog, name: string, index = 0) {
  const box = dialog.getAllByRole('checkbox', { name }).at(index)

  if (!box) throw new Error(`no checkbox ${index} named ${name}`)

  return box
}

describe('TaskDescription', () => {
  beforeEach(() => {
    stubMatchMedia(true)
    localStorage.clear()
  })

  test('shows the description as markdown with no editor', async () => {
    const { dialog } = await renderTask({
      ...FOOTER_TASK,
      description: '# Plan\n\n- one\n- two',
    })

    expect(dialog.getByRole('heading', { level: 1, name: 'Plan' })).toBeVisible()
    expect(dialog.getAllByRole('listitem')).toHaveLength(2)
    expect(dialog.queryByRole('textbox', EDITOR)).toBeNull()
    expect(section(dialog).getByRole('radio', VIEW)).toBeChecked()
  })

  test('says there is no description', async () => {
    const { dialog } = await renderTask()

    expect(dialog.getByText('Опису немає')).toBeVisible()
  })

  test('shows a script and raw html as text', async () => {
    const { dialog } = await renderTask({
      ...FOOTER_TASK,
      description: '<script>window.hacked = 1</script> <b>x</b>',
    })

    expect(
      dialog.getByText('<script>window.hacked = 1</script> <b>x</b>'),
    ).toBeVisible()
    expect(document.querySelector('script')).toBeNull()
    expect(dialog.queryByText('x', { selector: 'b' })).toBeNull()
  })

  test('opens an editor with the text when the edit switch is chosen', async () => {
    const { dialog } = await renderTask({ ...FOOTER_TASK, description: 'Notes' })

    expect(openEditor(dialog)).toHaveValue('Notes')
    expect(section(dialog).getByRole('radio', EDIT)).toBeChecked()
  })

  test('saves on blur and goes back to the rendered text', async () => {
    const { dialog, fetchMock } = await renderTask()

    const editor = openEditor(dialog)

    typeDescription(editor, '# Plan')
    fireEvent.blur(editor)

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { description: '# Plan', expectedUpdatedAt: FOOTER_TASK.updatedAt },
      ]),
    )
    expect(
      await dialog.findByRole('heading', { level: 1, name: 'Plan' }),
    ).toBeVisible()
    expect(dialog.queryByRole('textbox', EDITOR)).toBeNull()
  })

  test('saves on Ctrl+Enter', async () => {
    const { dialog, fetchMock } = await renderTask()

    const editor = openEditor(dialog)

    typeDescription(editor, 'Notes')
    fireEvent.keyDown(editor, { key: 'Enter', ctrlKey: true })

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { description: 'Notes', expectedUpdatedAt: FOOTER_TASK.updatedAt },
      ]),
    )
    expect(dialog.queryByRole('textbox', EDITOR)).toBeNull()
  })

  test('saves when the view switch is chosen', async () => {
    const { dialog, fetchMock } = await renderTask()

    typeDescription(openEditor(dialog), 'Notes')
    fireEvent.click(section(dialog).getByRole('radio', VIEW))

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { description: 'Notes', expectedUpdatedAt: FOOTER_TASK.updatedAt },
      ]),
    )
  })

  test('does not save while the focus moves inside the editor', async () => {
    const { dialog, fetchMock } = await renderTask()

    const editor = openEditor(dialog)

    typeDescription(editor, 'Notes')
    fireEvent.blur(editor, {
      relatedTarget: section(dialog).getByRole('radio', VIEW),
    })

    expect(await patchesOf(fetchMock)).toEqual([])
    expect(dialog.getByRole('textbox', EDITOR)).toBeVisible()
  })

  test('drops the edit on Escape and keeps the dialog open', async () => {
    const { dialog, fetchMock } = await renderTask({
      ...FOOTER_TASK,
      description: 'Notes',
    })

    const editor = openEditor(dialog)

    typeDescription(editor, 'Changed')

    expect(fireEvent.keyDown(editor, { key: 'Escape' })).toBe(false)
    expect(dialog.queryByRole('textbox', EDITOR)).toBeNull()
    expect(dialog.getByText('Notes')).toBeInTheDocument()
    expect(await patchesOf(fetchMock)).toEqual([])
  })

  test('saves the unsaved edit silently when the dialog closes', async () => {
    const { dialog, fetchMock } = await renderTask()

    typeDescription(openEditor(dialog), 'Half-written')
    clickCloseButton()

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { description: 'Half-written', expectedUpdatedAt: FOOTER_TASK.updatedAt },
      ]),
    )
  })

  test('shows the old text and a toast when the server fails', async () => {
    const { dialog, failUpdate } = await renderTask({
      ...FOOTER_TASK,
      description: 'Notes',
    })

    failUpdate(true)

    const editor = openEditor(dialog)

    typeDescription(editor, 'Changed')
    fireEvent.blur(editor)

    expect(await screen.findByText('Не вдалося зберегти зміни')).toBeVisible()
    await waitFor(() => expect(dialog.getByText('Notes')).toBeInTheDocument())
  })

  describe('draft', () => {
    const DRAFT_KEY =
      'atrium.draft.f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11.b0000000-0000-4000-8000-000000000001.description'

    function storedText() {
      const stored = localStorage.getItem(DRAFT_KEY)

      if (stored === null) return null

      return draftSchema.parse(JSON.parse(stored)).text
    }

    function seedDraft(text: string) {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ text, savedAt: Date.now() }))
    }

    test('is kept while the user types', async () => {
      const { dialog } = await renderTask()

      typeDescription(openEditor(dialog), 'Half-written')

      expect(storedText()).toBeNull()
      await waitFor(() => expect(storedText()).toBe('Half-written'))
    })

    test('is not kept when the text is the saved one', async () => {
      const { dialog } = await renderTask({ ...FOOTER_TASK, description: 'Notes' })

      const editor = openEditor(dialog)

      typeDescription(editor, 'Changed')
      typeDescription(editor, 'Notes')

      await waitFor(() => expect(storedText()).toBeNull())
    })

    test('opens the editor with the text and a note after a reload', async () => {
      seedDraft('Written before the reload')

      const { dialog, fetchMock } = await renderTask({
        ...FOOTER_TASK,
        description: 'Notes',
      })

      expect(await patchesOf(fetchMock)).toEqual([])
      expect(dialog.getByRole('textbox', EDITOR)).toHaveValue(
        'Written before the reload',
      )
      expect(section(dialog).getByRole('radio', EDIT)).toBeChecked()
      expect(dialog.getByText('Відновлено чернетку')).toBeVisible()
    })

    test('does not restore a draft equal to the saved text', async () => {
      seedDraft('Notes')

      const { dialog } = await renderTask({ ...FOOTER_TASK, description: 'Notes' })

      expect(dialog.queryByRole('textbox', EDITOR)).toBeNull()
      expect(dialog.queryByText('Відновлено чернетку')).toBeNull()
    })

    test('is not restored for a reader who cannot edit', async () => {
      seedDraft('Written before the reload')

      const { dialog } = await renderTask(FOOTER_TASK, 'guest')

      expect(dialog.queryByRole('textbox', EDITOR)).toBeNull()
      expect(dialog.queryByText('Відновлено чернетку')).toBeNull()
    })

    test('comes back when the dialog is closed with a failed save and opened again', async () => {
      const { dialog, failUpdate, router } = await renderTask({
        ...FOOTER_TASK,
        description: 'Notes',
      })

      failUpdate(true)
      typeDescription(openEditor(dialog), 'Changed')
      fireEvent.keyDown(dialog.getByRole('textbox', EDITOR), {
        key: 'Enter',
        ctrlKey: true,
      })
      await screen.findByText('Не вдалося зберегти зміни')
      clickCloseButton()
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

      router.history.push(TASK_URL)

      const reopened = within(await screen.findByRole('dialog'))

      expect(await reopened.findByRole('textbox', EDITOR)).toHaveValue('Changed')
      expect(reopened.getByText('Відновлено чернетку')).toBeVisible()
    })

    test('is thrown away with the edit by Скасувати', async () => {
      seedDraft('Not needed')

      const { dialog, fetchMock } = await renderTask({
        ...FOOTER_TASK,
        description: 'Notes',
      })

      fireEvent.click(dialog.getByRole('button', { name: 'Скасувати' }))

      expect(dialog.queryByRole('textbox', EDITOR)).toBeNull()
      expect(dialog.getByText('Notes')).toBeVisible()
      expect(dialog.queryByText('Відновлено чернетку')).toBeNull()
      expect(storedText()).toBeNull()
      expect(await patchesOf(fetchMock)).toEqual([])
    })

    test('is removed when the description is saved', async () => {
      seedDraft('Final text')

      const { dialog, fetchMock } = await renderTask()

      fireEvent.blur(dialog.getByRole('textbox', EDITOR))

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([
          { description: 'Final text', expectedUpdatedAt: FOOTER_TASK.updatedAt },
        ]),
      )
      await waitFor(() => expect(storedText()).toBeNull())
      expect(dialog.queryByText('Відновлено чернетку')).toBeNull()
    })

    test('is removed when the edit is dropped with Escape', async () => {
      seedDraft('Not needed')

      const { dialog } = await renderTask()

      fireEvent.keyDown(dialog.getByRole('textbox', EDITOR), { key: 'Escape' })

      expect(storedText()).toBeNull()
    })

    test('is removed when the dialog closes and the edit is saved', async () => {
      const { dialog, fetchMock } = await renderTask()

      typeDescription(openEditor(dialog), 'Half-written')
      clickCloseButton()

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([
          { description: 'Half-written', expectedUpdatedAt: FOOTER_TASK.updatedAt },
        ]),
      )
      await waitFor(() => expect(storedText()).toBeNull())
    })

    test('stays when the save fails', async () => {
      seedDraft('Will fail')

      const { dialog, failUpdate } = await renderTask()

      failUpdate(true)
      fireEvent.blur(dialog.getByRole('textbox', EDITOR))

      expect(await screen.findByText('Не вдалося зберегти зміни')).toBeVisible()
      expect(storedText()).toBe('Will fail')
    })
  })

  describe('checkboxes', () => {
    const STEPS = {
      ...FOOTER_TASK,
      description: '- [ ] Write a test\n- [x] Read the issue\n- [ ] Write a test',
    }

    test('toggles the clicked step and sends the ordinary task patch', async () => {
      const { dialog, fetchMock } = await renderTask(STEPS)

      expect(checkboxAt(dialog, 'Write a test', 1)).toBeEnabled()

      fireEvent.click(checkboxAt(dialog, 'Write a test', 1))

      await waitFor(() =>
        expect(checkboxAt(dialog, 'Write a test', 1)).toBeChecked(),
      )
      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([
          {
            description:
              '- [ ] Write a test\n- [x] Read the issue\n- [x] Write a test',
            expectedUpdatedAt: STEPS.updatedAt,
          },
        ]),
      )
      expect(checkboxAt(dialog, 'Write a test')).not.toBeChecked()
    })

    test('builds the next toggle on the text the first one saved', async () => {
      const { dialog, fetchMock } = await renderTask(STEPS)

      fireEvent.click(dialog.getByRole('checkbox', { name: 'Read the issue' }))

      await waitFor(() =>
        expect(
          dialog.getByRole('checkbox', { name: 'Read the issue' }),
        ).not.toBeChecked(),
      )

      fireEvent.click(checkboxAt(dialog, 'Write a test'))

      await waitFor(async () =>
        expect(await patchesOf(fetchMock)).toEqual([
          {
            description:
              '- [ ] Write a test\n- [ ] Read the issue\n- [ ] Write a test',
            expectedUpdatedAt: STEPS.updatedAt,
          },
          {
            description:
              '- [x] Write a test\n- [ ] Read the issue\n- [ ] Write a test',
            expectedUpdatedAt: '2026-12-08T10:00:01.000Z',
          },
        ]),
      )
    })

    test('are disabled for someone who may not change the task', async () => {
      const { dialog, fetchMock } = await renderTask(STEPS, 'guest')

      const boxes = dialog.getAllByRole('checkbox')

      expect(boxes).toHaveLength(3)
      boxes.forEach((box) => expect(box).toBeDisabled())
      expect(await patchesOf(fetchMock)).toEqual([])
    })

    test('go back and show a toast when the server fails', async () => {
      const { dialog, fetchMock, failUpdate } = await renderTask(STEPS)

      failUpdate(true)

      fireEvent.click(dialog.getByRole('checkbox', { name: 'Read the issue' }))

      await waitFor(async () => expect(await patchesOf(fetchMock)).toHaveLength(1))

      expect(await screen.findByText('Не вдалося зберегти зміни')).toBeVisible()
      await waitFor(() =>
        expect(
          dialog.getByRole('checkbox', { name: 'Read the issue' }),
        ).toBeChecked(),
      )
    })
  })
})
