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

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const EDIT = { name: 'Редагувати' }

const VIEW = { name: 'Перегляд' }

const EDITOR = { name: 'Опис' }

type Dialog = ReturnType<typeof within>

async function renderTask(task: Task = FOOTER_TASK, role: WorkspaceRole = 'member') {
  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT], { tasks: [task] })

  await renderRoute(TASK_URL)

  const dialog = within(await screen.findByRole('dialog'))

  await dialog.findByLabelText('Назва')

  return { ...api, dialog }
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
  beforeEach(() => stubMatchMedia(true))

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
      expect(await patchesOf(fetchMock)).toEqual([{ description: '# Plan' }]),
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
      expect(await patchesOf(fetchMock)).toEqual([{ description: 'Notes' }]),
    )
    expect(dialog.queryByRole('textbox', EDITOR)).toBeNull()
  })

  test('saves when the view switch is chosen', async () => {
    const { dialog, fetchMock } = await renderTask()

    typeDescription(openEditor(dialog), 'Notes')
    fireEvent.click(section(dialog).getByRole('radio', VIEW))

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([{ description: 'Notes' }]),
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
      expect(await patchesOf(fetchMock)).toEqual([{ description: 'Half-written' }]),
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
          },
          {
            description:
              '- [x] Write a test\n- [ ] Read the issue\n- [ ] Write a test',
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
