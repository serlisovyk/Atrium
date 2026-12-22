import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { fillField } from '@shared/testing/fill-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  clickCloseButton,
  FOOTER_TASK,
  TASKS,
  patchesOf,
  stubTasksApi,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

async function renderTask() {
  const api = stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

  await renderRoute(TASK_URL)

  const dialog = within(await screen.findByRole('dialog'))

  const title = await dialog.findByLabelText('Назва')

  return { ...api, dialog, title }
}

describe('TaskTitle', () => {
  beforeEach(() => {
    stubMatchMedia(true)
    localStorage.clear()
  })

  test('saves the trimmed title when the focus leaves and shows it in the list behind', async () => {
    const { title, fetchMock } = await renderTask()

    fillField('Назва', ' Draw the new footer ')
    fireEvent.blur(title)

    expect(
      await screen.findByText('Draw the new footer', { selector: 'p a' }),
    ).toBeVisible()
    expect(await patchesOf(fetchMock)).toEqual([
      { title: 'Draw the new footer', expectedUpdatedAt: FOOTER_TASK.updatedAt },
    ])
  })

  test('saves on Enter and does not add a line', async () => {
    const { title, fetchMock } = await renderTask()

    act(() => title.focus())
    fillField('Назва', 'Draw the new footer')

    const isDefaultKept = fireEvent.keyDown(title, { key: 'Enter' })

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { title: 'Draw the new footer', expectedUpdatedAt: FOOTER_TASK.updatedAt },
      ]),
    )
    expect(isDefaultKept).toBe(false)
    expect(title).not.toHaveFocus()
  })

  test('drops the edit on Escape and keeps the dialog open', async () => {
    const { title, fetchMock } = await renderTask()

    act(() => title.focus())
    fillField('Назва', 'Draw the new footer')

    const isDefaultKept = fireEvent.keyDown(title, { key: 'Escape' })

    expect(isDefaultKept).toBe(false)
    expect(title).toHaveValue('Draw the footer')

    act(() => title.blur())

    expect(await patchesOf(fetchMock)).toEqual([])
  })

  test('lets Escape close the dialog when there is nothing to drop', async () => {
    const { title } = await renderTask()

    act(() => title.focus())

    expect(fireEvent.keyDown(title, { key: 'Escape' })).toBe(true)
  })

  test('refuses an empty title, keeps the text and sends nothing', async () => {
    const { dialog, title, fetchMock } = await renderTask()

    fillField('Назва', '  ')
    fireEvent.blur(title)

    expect(await dialog.findByText("Обов'язкове поле")).toBeVisible()
    expect(title).toHaveValue('  ')
    expect(await patchesOf(fetchMock)).toEqual([])
  })

  test('goes back to the old title and shows a toast when the server fails', async () => {
    const { title, failUpdate } = await renderTask()

    failUpdate(true)
    fillField('Назва', 'Another title')
    fireEvent.blur(title)

    expect(await screen.findByText('Не вдалося зберегти зміни')).toBeVisible()
    await waitFor(() => expect(title).toHaveValue('Draw the footer'))
  })

  test('takes a foreign title while it has the focus and was not edited', async () => {
    const { title, replaceTask } = await renderTask()

    act(() => title.focus())
    act(() => fakeSocket.serverConnects())

    const foreign = { ...FOOTER_TASK, title: 'Renamed elsewhere' }

    replaceTask(foreign)
    act(() => {
      fakeSocket.serverEmits(SOCKET_EVENT.TASK_UPDATED, {
        originId: OTHER_TAB_ID,
        projectId: PROJECT.id,
        task: foreign,
      })
    })

    expect(
      await screen.findByText('Renamed elsewhere', { selector: 'p a' }),
    ).toBeVisible()
    await waitFor(() => expect(title).toHaveValue('Renamed elsewhere'))
  })

  test('saves the unsaved edit when the dialog closes', async () => {
    const { fetchMock } = await renderTask()

    fillField('Назва', 'Draw the new footer')
    clickCloseButton()

    await waitFor(async () =>
      expect(await patchesOf(fetchMock)).toEqual([
        { title: 'Draw the new footer', expectedUpdatedAt: FOOTER_TASK.updatedAt },
      ]),
    )
  })
})
