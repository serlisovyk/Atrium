import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import type { TrashedTask, WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import {
  stubTasksApi,
  TRASH,
  TRASHED_FOOTER,
  TRASHED_SUBTASK,
} from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const TRASH_URL = '/workspaces/ada-lab/projects/WEB/trash'

const TRASH_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/trash'

interface RenderTrashOptions {
  role?: WorkspaceRole
  url?: string
  trash?: readonly TrashedTask[]
}

async function renderTrash(options: RenderTrashOptions = {}) {
  const { role = 'owner', url = TRASH_URL, trash = TRASH } = options

  const api = stubTasksApi({ ...WORKSPACE, role }, [PROJECT, ARCHIVED_PROJECT], {
    trash,
  })

  const result = await renderRoute(url)

  await screen.findByRole('heading', { level: 1, name: 'Кошик' })

  return { ...api, ...result }
}

function rowOf(key: string) {
  const row = screen.getByText(key).closest('li')

  if (!row) throw new Error(`no row for ${key}`)

  return within(row)
}

function requestsOf(
  fetchMock: Awaited<ReturnType<typeof renderTrash>>['fetchMock'],
  method: string,
) {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .filter((request) => request.method === method)
}

describe('ProjectTrash', () => {
  beforeEach(() => stubMatchMedia(true))

  afterEach(() => vi.useRealTimers())

  describe('the header', () => {
    test('links back to the project and names the page', async () => {
      await renderTrash()

      expect(screen.getByRole('link', { name: 'Website' })).toHaveAttribute(
        'href',
        '/workspaces/ada-lab/projects/WEB',
      )
    })
  })

  describe('the rows', () => {
    test('show the key, the title, who deleted the task and the subtasks that went with it', async () => {
      await renderTrash()

      await screen.findByText('WEB-11')

      const footer = rowOf('WEB-11')

      expect(footer.getByText('Draw the footer')).toBeVisible()
      expect(footer.getByText(/Видалено .*, Linus/)).toBeVisible()
      expect(footer.getByText('Підзадач: 2')).toBeVisible()
      expect(rowOf('WEB-12').queryByText(/Підзадач/)).toBeNull()
    })

    test('say in how many days the task is deleted for good', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2026-12-20T10:00:00.000Z'))

      await renderTrash()

      await screen.findByText('WEB-11')

      expect(rowOf('WEB-11').getByText('Видалиться через 25 днів')).toBeVisible()
      expect(rowOf('WEB-12').getByText('Видалиться через 24 дні')).toBeVisible()
    })

    test('say that the task is deleted today on the last day and after it', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      vi.setSystemTime(new Date('2027-01-13T12:00:00.000Z'))

      await renderTrash()

      await screen.findByText('WEB-11')

      expect(rowOf('WEB-11').getByText('Видалиться сьогодні')).toBeVisible()
      expect(rowOf('WEB-12').getByText('Видалиться сьогодні')).toBeVisible()
    })

    test('keep the order of the response', async () => {
      await renderTrash()

      const keys = (await screen.findAllByRole('listitem')).map(
        (item) => /WEB-\d+/.exec(item.textContent)?.[0],
      )

      expect(keys).toEqual(['WEB-11', 'WEB-12'])
    })

    test('name a person who is gone', async () => {
      await renderTrash({ trash: [TRASHED_SUBTASK] })

      await screen.findByText('WEB-13')

      const row = rowOf('WEB-13')

      expect(
        row.getByText(
          /^Видалено \d+ груд\. 2026 р\.,? \d{2}:\d{2}, Видалений користувач$/,
        ),
      ).toBeVisible()
    })
  })

  describe('the states', () => {
    test('shows a skeleton while the trash loads', async () => {
      const api = stubTasksApi(WORKSPACE, [PROJECT], { trash: TRASH })

      const release = holdRequests(api.fetchMock, TRASH_PATH)

      await renderRoute(TRASH_URL)

      expect(
        await screen.findByRole('status', { name: 'Завантаження кошика' }),
      ).toBeVisible()

      release()

      expect(await screen.findByText('WEB-11')).toBeVisible()
      expect(
        screen.queryByRole('status', { name: 'Завантаження кошика' }),
      ).toBeNull()
    })

    test('says that the trash is empty', async () => {
      await renderTrash({ trash: [] })

      expect(await screen.findByText('Кошик порожній')).toBeVisible()
      expect(screen.queryByRole('button', { name: 'Очистити кошик' })).toBeNull()
    })

    test('shows an error with a retry when the load fails', async () => {
      const api = stubTasksApi(WORKSPACE, [PROJECT], { trash: TRASH })

      api.failTrash(true)

      await renderRoute(TRASH_URL)

      expect(await screen.findByText('Не вдалося завантажити кошик')).toBeVisible()

      api.failTrash(false)
      fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(await screen.findByText('WEB-11')).toBeVisible()
    })
  })

  describe('restoring', () => {
    test('puts the task back and drops its row', async () => {
      const { fetchMock } = await renderTrash()

      fireEvent.click(
        await screen.findByRole('button', { name: 'Відновити WEB-11' }),
      )

      await waitFor(() => expect(screen.queryByText('WEB-11')).toBeNull())
      expect(screen.getByText('WEB-12')).toBeVisible()
      expect(
        requestsOf(fetchMock, 'POST').map(({ url }) => new URL(url).pathname),
      ).toEqual(['/api/v1/workspaces/ada-lab/projects/WEB/tasks/11/restore'])
    })

    test('tells to restore the parent first when the parent is in the trash', async () => {
      await renderTrash({ trash: [TRASHED_FOOTER, TRASHED_SUBTASK] })

      fireEvent.click(
        await screen.findByRole('button', { name: 'Відновити WEB-13' }),
      )

      expect(
        await within(await screen.findByRole('alert')).findByText(
          'Спочатку відновіть батьківську задачу WEB-11',
        ),
      ).toBeVisible()
      expect(screen.getByText('WEB-13')).toBeVisible()
    })

    test('shows a general error under the row when it fails', async () => {
      const { failTrashWrites } = await renderTrash()

      failTrashWrites(true)
      fireEvent.click(
        await screen.findByRole('button', { name: 'Відновити WEB-11' }),
      )

      expect(await screen.findByText('Не вдалося відновити задачу')).toBeVisible()
      expect(screen.getByText('WEB-11')).toBeVisible()
    })
  })

  describe('deleting for good', () => {
    test('asks first, and keeps the task when it is cancelled', async () => {
      const { fetchMock } = await renderTrash()

      fireEvent.click(
        await screen.findByRole('button', { name: 'Видалити WEB-12 назавжди' }),
      )

      const dialog = within(await screen.findByRole('dialog'))

      expect(dialog.getByText(/WEB-12 буде видалено назавжди/)).toBeVisible()

      fireEvent.click(dialog.getByRole('button', { name: 'Скасувати' }))

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      expect(screen.getByText('WEB-12')).toBeVisible()
      expect(requestsOf(fetchMock, 'DELETE')).toHaveLength(0)
    })

    test('names the subtasks that go with the task', async () => {
      await renderTrash()

      fireEvent.click(
        await screen.findByRole('button', { name: 'Видалити WEB-11 назавжди' }),
      )

      expect(
        within(await screen.findByRole('dialog')).getByText(
          /WEB-11 і її підзадачі \(2\) буде видалено назавжди/,
        ),
      ).toBeVisible()
    })

    test('deletes the task for good after the confirmation', async () => {
      const { fetchMock } = await renderTrash()

      fireEvent.click(
        await screen.findByRole('button', { name: 'Видалити WEB-12 назавжди' }),
      )
      fireEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Видалити назавжди',
        }),
      )

      await waitFor(() => expect(screen.queryByText('WEB-12')).toBeNull())
      expect(
        requestsOf(fetchMock, 'DELETE').map(({ url }) => new URL(url).pathname),
      ).toEqual(['/api/v1/workspaces/ada-lab/projects/WEB/trash/12'])
    })

    test('shows an error when the deletion fails', async () => {
      const { failTrashWrites } = await renderTrash()

      failTrashWrites(true)
      fireEvent.click(
        await screen.findByRole('button', { name: 'Видалити WEB-12 назавжди' }),
      )
      fireEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Видалити назавжди',
        }),
      )

      expect(await screen.findByText('Не вдалося видалити задачу')).toBeVisible()
      expect(screen.getByText('WEB-12')).toBeVisible()
    })
  })

  describe('emptying', () => {
    test('empties the trash after the confirmation', async () => {
      const { fetchMock } = await renderTrash()

      fireEvent.click(await screen.findByRole('button', { name: 'Очистити кошик' }))

      const dialog = within(await screen.findByRole('dialog'))

      expect(dialog.getByText(/кошику \(2\)/)).toBeVisible()

      fireEvent.click(dialog.getByRole('button', { name: 'Очистити' }))

      expect(await screen.findByText('Кошик порожній')).toBeVisible()
      expect(
        requestsOf(fetchMock, 'DELETE').map(({ url }) => new URL(url).pathname),
      ).toEqual(['/api/v1/workspaces/ada-lab/projects/WEB/trash'])
    })

    test('keeps the trash when the confirmation is cancelled', async () => {
      const { fetchMock } = await renderTrash()

      fireEvent.click(await screen.findByRole('button', { name: 'Очистити кошик' }))
      fireEvent.click(
        within(await screen.findByRole('dialog')).getByRole('button', {
          name: 'Скасувати',
        }),
      )

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
      expect(screen.getByText('WEB-11')).toBeVisible()
      expect(requestsOf(fetchMock, 'DELETE')).toHaveLength(0)
    })
  })

  describe('who sees which button', () => {
    test.each(['owner', 'admin'] as const)(
      'offers an %s to restore, delete for good and empty',
      async (role) => {
        await renderTrash({ role })

        expect(
          await screen.findByRole('button', { name: 'Відновити WEB-12' }),
        ).toBeVisible()
        expect(
          screen.getByRole('button', { name: 'Видалити WEB-12 назавжди' }),
        ).toBeVisible()
        expect(screen.getByRole('button', { name: 'Очистити кошик' })).toBeVisible()
      },
    )

    test('offers a member to restore only the tasks they created, and nothing for good', async () => {
      await renderTrash({ role: 'member' })

      expect(
        await screen.findByRole('button', { name: 'Відновити WEB-11' }),
      ).toBeVisible()
      expect(screen.queryByRole('button', { name: 'Відновити WEB-12' })).toBeNull()
      expect(screen.queryByRole('button', { name: /назавжди/ })).toBeNull()
      expect(screen.queryByRole('button', { name: 'Очистити кошик' })).toBeNull()
    })

    test('shows a guest the list without any button', async () => {
      await renderTrash({ role: 'guest' })

      expect(await screen.findByText('WEB-11')).toBeVisible()
      expect(
        within(screen.getByRole('region', { name: 'Кошик проєкту' })).queryByRole(
          'button',
        ),
      ).toBeNull()
    })

    test('does not offer to restore in an archived project', async () => {
      await renderTrash({ url: '/workspaces/ada-lab/projects/OLD/trash' })

      expect(await screen.findByText('WEB-11')).toBeVisible()
      expect(screen.queryByRole('button', { name: /Відновити/ })).toBeNull()
    })
  })

  describe('the entry', () => {
    test('is a link of the project header for everyone who sees the project', async () => {
      stubTasksApi({ ...WORKSPACE, role: 'guest' }, [PROJECT], { trash: TRASH })

      await renderRoute('/workspaces/ada-lab/projects/WEB')

      expect(await screen.findByRole('link', { name: 'Кошик' })).toHaveAttribute(
        'href',
        TRASH_URL,
      )
    })
  })
})
