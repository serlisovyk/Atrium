import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { stubXhr } from '@shared/testing/stub-xhr'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  clickCloseButton,
  FOOTER_TASK,
  patchesOf,
  stubTasksApi,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const EDITOR = { name: 'Опис' }

const REFERENCE = /^Notes!\[a\.png\]\(atrium-file:[0-9a-f-]{36}\)$/

async function renderEditor() {
  const xhrs = stubXhr()
  const task = { ...FOOTER_TASK, description: 'Notes' }
  const api = stubTasksApi({ ...WORKSPACE, role: 'member' }, [PROJECT], {
    tasks: [task],
  })

  await renderRoute(TASK_URL)

  const dialog = within(await screen.findByRole('dialog'))

  await dialog.findByLabelText('Назва')

  const section = within(dialog.getByRole('region', EDITOR))

  fireEvent.click(section.getByRole('radio', { name: 'Редагувати' }))

  const editor = dialog.getByRole<HTMLTextAreaElement>('textbox', EDITOR)

  editor.setSelectionRange(editor.value.length, editor.value.length)
  fireEvent.paste(editor, {
    clipboardData: {
      files: [new File(['abc'], 'a.png', { type: 'image/png' })],
      getData: () => '',
    },
  })

  return { ...api, dialog, section, editor, xhrs }
}

async function finishUpload(xhrs: ReturnType<typeof stubXhr>) {
  await waitFor(() => expect(xhrs).toHaveLength(1))
  await act(async () => {
    xhrs[0]?.respond(204)
    await Promise.resolve()
  })
}

async function descriptionsOf(
  fetchMock: Awaited<ReturnType<typeof renderEditor>>['fetchMock'],
) {
  const bodies = await patchesOf(fetchMock)

  return bodies.map((body) => JSON.stringify(body))
}

describe('TaskDescription pictures', () => {
  beforeEach(() => {
    stubMatchMedia(true)
    localStorage.clear()
  })

  test('saves nothing while a picture uploads and saves it after the last one', async () => {
    const { fetchMock, editor, xhrs } = await renderEditor()

    fireEvent.blur(editor)
    fireEvent.keyDown(editor, { key: 'Enter', ctrlKey: true })

    expect(await patchesOf(fetchMock)).toEqual([])

    await finishUpload(xhrs)

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        {
          description: expect.stringMatching(REFERENCE),
          expectedUpdatedAt: FOOTER_TASK.updatedAt,
        },
      ]),
    )
  })

  test('saves the text without the line an undo brought back', async () => {
    const { dialog, fetchMock, editor, xhrs } = await renderEditor()
    const placeholder = editor.value

    await finishUpload(xhrs)
    await waitFor(() => expect(editor.value).toMatch(REFERENCE))

    fireEvent.change(editor, { target: { value: `Typed ${placeholder}` } })
    fireEvent.blur(editor)

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        {
          description: 'Typed Notes',
          expectedUpdatedAt: FOOTER_TASK.updatedAt,
        },
      ]),
    )
    expect(dialog.queryByText(/Завантаження a\.png/)).toBeNull()
  })

  test('keeps uploading under the preview and saves then', async () => {
    const { dialog, section, fetchMock, xhrs } = await renderEditor()

    fireEvent.click(section.getByRole('radio', { name: 'Перегляд' }))

    expect(dialog.queryByRole('textbox', EDITOR)).toBeNull()
    expect(section.getByRole('status')).toHaveTextContent('Завантажуються картинки')

    await finishUpload(xhrs)

    await waitFor(async () =>
      expect(await descriptionsOf(fetchMock)).toEqual([
        expect.stringContaining('atrium-file:'),
      ]),
    )
  })

  test('saves the text without the picture when the dialog closes first', async () => {
    const { fetchMock, editor, xhrs } = await renderEditor()

    await waitFor(() => expect(xhrs).toHaveLength(1))
    fireEvent.change(editor, { target: { value: `Typed\n${editor.value}` } })
    clickCloseButton()

    await waitFor(async () =>
      expect(await descriptionsOf(fetchMock)).toEqual([
        JSON.stringify({
          description: 'Typed\nNotes',
          expectedUpdatedAt: FOOTER_TASK.updatedAt,
        }),
      ]),
    )
    expect(xhrs[0]?.abort).toHaveBeenCalled()
  })
})
