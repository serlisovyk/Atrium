import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, type Task, type WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { fillField } from '@shared/testing/fill-field'
import { getField } from '@shared/testing/get-field'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { AUTH_RESPONSE } from '@features/auth/testing'
import {
  ARCHIVED_PROJECT,
  PROJECT,
  SECOND_PROJECT,
} from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import {
  CONTACT_TASK,
  DONE_STATUS,
  FOOTER_TASK,
  IDEA_TASK,
  MENU_TASK,
  stubTasksApi,
  type StubTaskLink,
} from '../../testing'

const TASK_URL = '/workspaces/ada-lab/projects/WEB/tasks/1'

const OTHER_TAB_ID = '0b5e8f7a-4c1d-4e2b-9a3f-6d8c1e2f3a4b'

const MOBILE_TASK: Task = {
  ...CONTACT_TASK,
  id: 'b0000000-0000-4000-8000-000000000010',
  number: 2,
  key: 'MOB-2',
  title: 'Ship the app',
}

const SHIPPED_TASK: Task = {
  ...CONTACT_TASK,
  id: 'b0000000-0000-4000-8000-000000000011',
  number: 7,
  key: 'WEB-7',
  title: 'Cut the release',
  statusId: DONE_STATUS.id,
}

const OLD_TASK: Task = {
  ...FOOTER_TASK,
  id: 'b0000000-0000-4000-8000-000000000012',
  key: 'OLD-1',
  title: 'Retire the site',
}

const TASKS = [
  FOOTER_TASK,
  CONTACT_TASK,
  MENU_TASK,
  IDEA_TASK,
  SHIPPED_TASK,
  MOBILE_TASK,
  OLD_TASK,
]

const LINKS: readonly StubTaskLink[] = [
  { type: 'blocks', from: 'WEB-3', to: 'WEB-1' },
  { type: 'relates', from: 'WEB-1', to: 'WEB-2' },
  { type: 'duplicates', from: 'WEB-1', to: 'WEB-4' },
]

const ADD_LINK = { name: /Додати зв’язок/ }

interface RenderTaskOptions {
  role?: WorkspaceRole
  url?: string
  links?: readonly StubTaskLink[]
  tasks?: readonly Task[]
  isFailing?: boolean
}

async function renderTask({
  role = 'member',
  url = TASK_URL,
  links = LINKS,
  tasks = TASKS,
  isFailing = false,
}: RenderTaskOptions = {}) {
  const api = stubTasksApi(
    { ...WORKSPACE, role },
    [PROJECT, SECOND_PROJECT, ARCHIVED_PROJECT],
    { tasks, links },
  )

  api.failLinks(isFailing)

  const result = await renderRoute(url)

  const dialog = within(await screen.findByRole('dialog'))

  await dialog.findByLabelText('Назва')

  return { ...api, ...result, dialog }
}

async function requestsTo(
  fetchMock: ReturnType<typeof stubTasksApi>['fetchMock'],
  method: string,
) {
  const calls = fetchMock.mock.calls.filter(([request]) => {
    return request instanceof Request && request.method === method
  })

  return Promise.all(
    calls.map(async ([request]) => {
      const sent = request

      const { pathname } = new URL(sent.url)

      if (method === 'DELETE') return { pathname }

      return { pathname, body: (await sent.clone().json()) as unknown }
    }),
  )
}

function postsTo(fetchMock: ReturnType<typeof stubTasksApi>['fetchMock']) {
  return requestsTo(fetchMock, 'POST').then((requests) => {
    return requests.filter(({ pathname }) => pathname.endsWith('/links'))
  })
}

describe('TaskLinks', () => {
  beforeEach(() => stubMatchMedia(true))

  describe('reading', () => {
    test('shows the groups of the answer with the status of each task', async () => {
      const { dialog } = await renderTask()

      expect(
        await dialog.findByRole('heading', { level: 3, name: 'Зв’язки' }),
      ).toBeVisible()

      const blockedBy = within(dialog.getByRole('list', { name: 'Заблоковано' }))

      expect(blockedBy.getByText('WEB-3')).toBeVisible()
      expect(blockedBy.getByRole('link', { name: 'Fix the menu' })).toHaveAttribute(
        'href',
        '/workspaces/ada-lab/projects/WEB/tasks/3',
      )
      expect(blockedBy.getByText('У роботі')).toBeVisible()

      const relates = within(dialog.getByRole('list', { name: 'Пов’язана' }))

      expect(relates.getByText('WEB-2')).toBeVisible()
      expect(relates.getByText('Не розпочато')).toBeVisible()

      const duplicates = within(dialog.getByRole('list', { name: 'Дублікат' }))

      expect(duplicates.getByText('WEB-4')).toBeVisible()
    })

    test('draws no group that has no links', async () => {
      const { dialog } = await renderTask()

      await dialog.findByRole('list', { name: 'Заблоковано' })

      expect(dialog.queryByRole('list', { name: 'Блокує' })).toBeNull()
      expect(dialog.queryByRole('list', { name: 'Дублюється' })).toBeNull()
    })

    test('says so when the task has no links', async () => {
      const { dialog } = await renderTask({ links: [] })

      expect(await dialog.findByText('Зв’язків немає')).toBeVisible()
    })

    test('opens a task of another project at its own address', async () => {
      const { dialog } = await renderTask({
        links: [{ type: 'relates', from: 'WEB-1', to: 'MOB-2' }],
      })

      expect(
        await dialog.findByRole('link', { name: 'Ship the app' }),
      ).toHaveAttribute('href', '/workspaces/ada-lab/projects/MOB/tasks/2')
    })

    test('marks a closed task', async () => {
      const { dialog } = await renderTask({
        links: [{ type: 'blocks', from: 'WEB-7', to: 'WEB-1' }],
      })

      const link = await dialog.findByRole('link', { name: 'Cut the release' })

      const item = link.closest('li')

      expect(item).toHaveAttribute('data-closed', 'true')
      expect(item).toHaveTextContent('Виконано')
    })

    test('shows a retry when the links cannot be loaded', async () => {
      const { dialog, failLinks } = await renderTask({ isFailing: true })

      expect(await dialog.findByText('Не вдалося завантажити зв’язки')).toBeVisible()

      failLinks(false)
      fireEvent.click(dialog.getByRole('button', { name: 'Спробувати ще раз' }))

      expect(await dialog.findByRole('list', { name: 'Заблоковано' })).toBeVisible()
    })
  })

  describe('adding', () => {
    test('adds a link to a key typed in and shows it at once', async () => {
      const { dialog, fetchMock } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      fillField('Задача', 'web-2')
      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      const blocks = within(await dialog.findByRole('list', { name: 'Блокує' }))

      expect(blocks.getByText('WEB-2')).toBeVisible()
      expect(
        blocks.getByRole('link', { name: 'Write the contact page' }),
      ).toBeVisible()
      expect(await postsTo(fetchMock)).toEqual([
        {
          pathname: '/api/v1/workspaces/ada-lab/projects/WEB/tasks/1/links',
          body: { type: 'blocks', taskKey: 'WEB-2' },
        },
      ])
      expect(getField('Задача', dialog)).toHaveValue('')
    })

    test('suggests the tasks of the project and filters them by key or title', async () => {
      const { dialog } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      const field = getField('Задача', dialog)

      fireEvent.focus(field)

      const names = () => {
        const list = screen.getByRole('listbox', { name: 'Задача', hidden: true })

        return within(list)
          .getAllByRole('option', { hidden: true })
          .map((option) => option.textContent)
      }

      expect(names()).toContain('WEB-3 Fix the menu')
      expect(names()).not.toContain('WEB-1 Draw the footer')
      expect(names()).not.toContain('MOB-2 Ship the app')

      fillField('Задача', 'menu')

      expect(names()).toEqual(['WEB-3 Fix the menu'])

      fillField('Задача', 'web-4')

      expect(names()).toEqual(['WEB-4 An old idea'])
    })

    test('picks a suggested task with the arrow keys and adds it', async () => {
      const { dialog, fetchMock } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      const field = getField('Задача', dialog)

      field.focus()
      fillField('Задача', 'menu')
      fireEvent.keyDown(field, { key: 'ArrowDown' })
      fireEvent.keyDown(field, { key: 'Enter' })

      expect(field).toHaveValue('WEB-3 Fix the menu')

      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      expect(await dialog.findByRole('list', { name: 'Блокує' })).toBeVisible()
      expect(await postsTo(fetchMock)).toEqual([
        expect.objectContaining({ body: { type: 'blocks', taskKey: 'WEB-3' } }),
      ])
    })

    test('sends «blocked by» from the other task as its source', async () => {
      const { dialog, fetchMock } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      fillField('Тип', 'blockedBy')
      fillField('Задача', 'WEB-3')
      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      const blockedBy = within(
        await dialog.findByRole('list', { name: 'Заблоковано' }),
      )

      expect(blockedBy.getByText('WEB-3')).toBeVisible()
      expect(await postsTo(fetchMock)).toEqual([
        {
          pathname: '/api/v1/workspaces/ada-lab/projects/WEB/tasks/3/links',
          body: { type: 'blocks', taskKey: 'WEB-1' },
        },
      ])
    })

    test('sends «duplicated by» from the other task, in another project too', async () => {
      const { dialog, fetchMock } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      fillField('Тип', 'duplicatedBy')
      fillField('Задача', 'mob-2')
      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      expect(await dialog.findByRole('list', { name: 'Дублюється' })).toBeVisible()
      expect(await postsTo(fetchMock)).toEqual([
        {
          pathname: '/api/v1/workspaces/ada-lab/projects/MOB/tasks/2/links',
          body: { type: 'duplicates', taskKey: 'WEB-1' },
        },
      ])
    })

    test('shows the new row before the answer when the task is in the list', async () => {
      const { dialog, holdLinkWrites } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      const release = holdLinkWrites()

      fillField('Задача', 'WEB-3')
      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      const blocks = within(await dialog.findByRole('list', { name: 'Блокує' }))

      expect(blocks.getByText('WEB-3')).toBeVisible()
      expect(blocks.getByText('У роботі')).toBeVisible()

      release()

      await waitFor(() => {
        expect(dialog.getByRole('button', ADD_LINK)).toBeEnabled()
      })
      expect(dialog.getByRole('list', { name: 'Блокує' })).toBeVisible()
    })

    test('waits for the answer when the task is of another project', async () => {
      const { dialog, holdLinkWrites } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      const release = holdLinkWrites()

      fillField('Задача', 'MOB-2')
      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      await waitFor(() => {
        expect(dialog.getByRole('button', ADD_LINK)).toBeDisabled()
      })
      expect(dialog.queryByRole('list', { name: 'Блокує' })).toBeNull()

      release()

      expect(await dialog.findByRole('list', { name: 'Блокує' })).toBeVisible()
    })

    test('says at the field that the link would make a cycle', async () => {
      const { dialog } = await renderTask()

      await dialog.findByRole('list', { name: 'Заблоковано' })

      fillField('Задача', 'WEB-3')
      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      expect(
        await dialog.findByText('Такий зв’язок замкне блокування задач у коло'),
      ).toBeVisible()
      expect(getField('Задача', dialog)).toBeInvalid()
      expect(dialog.queryByRole('list', { name: 'Блокує' })).toBeNull()
    })

    test('says at the field that the tasks are already linked', async () => {
      const { dialog } = await renderTask()

      await dialog.findByRole('list', { name: 'Пов’язана' })

      fillField('Тип', 'relates')
      fillField('Задача', 'WEB-2')
      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      expect(
        await dialog.findByText('Ці задачі вже пов’язані таким чином'),
      ).toBeVisible()
      expect(
        within(dialog.getByRole('list', { name: 'Пов’язана' })).getAllByRole(
          'listitem',
        ),
      ).toHaveLength(1)
    })

    test('says at the field that a task cannot be linked to itself', async () => {
      const { dialog } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      fillField('Задача', 'WEB-1')
      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      expect(
        await dialog.findByText('Задачу не можна пов’язати із собою'),
      ).toBeVisible()
    })

    test('rejects a text that does not start with a task key, without a request', async () => {
      const { dialog, fetchMock } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      fillField('Задача', 'menu')
      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      expect(await dialog.findByText('Некоректне значення')).toBeVisible()
      expect(await postsTo(fetchMock)).toEqual([])
    })

    test('asks for a task when the field is empty', async () => {
      const { dialog, fetchMock } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      expect(await dialog.findByText("Обов'язкове поле")).toBeVisible()
      expect(await postsTo(fetchMock)).toEqual([])
    })

    test('shows a missing task as the form error and keeps the text', async () => {
      const { dialog } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      fillField('Задача', 'WEB-99')
      fireEvent.click(dialog.getByRole('button', ADD_LINK))

      expect(await dialog.findByRole('alert')).toBeVisible()
      expect(getField('Задача', dialog)).toHaveValue('WEB-99')
      expect(dialog.queryByRole('list', { name: 'Блокує' })).toBeNull()
    })
  })

  describe('removing', () => {
    test('removes the link at once and sends the request', async () => {
      const { dialog, fetchMock, holdLinkWrites } = await renderTask()

      await dialog.findByRole('list', { name: 'Заблоковано' })

      const release = holdLinkWrites()

      fireEvent.click(
        dialog.getByRole('button', { name: 'Видалити зв’язок з WEB-3' }),
      )

      await waitFor(() => {
        expect(dialog.queryByRole('list', { name: 'Заблоковано' })).toBeNull()
      })

      release()

      await waitFor(async () =>
        expect(await requestsTo(fetchMock, 'DELETE')).toHaveLength(1),
      )
      expect(dialog.queryByRole('list', { name: 'Заблоковано' })).toBeNull()
    })

    test('puts the link back and says so when the request fails', async () => {
      const { dialog, failLinkWrites } = await renderTask()

      await dialog.findByRole('list', { name: 'Заблоковано' })

      failLinkWrites(true)

      fireEvent.click(
        dialog.getByRole('button', { name: 'Видалити зв’язок з WEB-3' }),
      )

      expect(await dialog.findByText('Не вдалося видалити зв’язок')).toBeVisible()
      expect(await dialog.findByRole('list', { name: 'Заблоковано' })).toBeVisible()
    })
  })

  describe('access', () => {
    test('is read-only in an archived project', async () => {
      const { dialog } = await renderTask({
        url: '/workspaces/ada-lab/projects/OLD/tasks/1',
        links: [{ type: 'relates', from: 'OLD-1', to: 'WEB-2' }],
      })

      expect(await dialog.findByRole('list', { name: 'Пов’язана' })).toBeVisible()
      expect(dialog.queryByRole('button', ADD_LINK)).toBeNull()
      expect(dialog.queryByRole('button', { name: /Видалити зв’язок/ })).toBeNull()
    })

    test('is read-only for a guest on a task that is not theirs', async () => {
      const { dialog } = await renderTask({ role: 'guest' })

      expect(await dialog.findByRole('list', { name: 'Заблоковано' })).toBeVisible()
      expect(dialog.queryByRole('button', ADD_LINK)).toBeNull()
      expect(dialog.queryByRole('button', { name: /Видалити зв’язок/ })).toBeNull()
    })

    test('lets a guest change the links of their own task', async () => {
      const { dialog } = await renderTask({
        role: 'guest',
        tasks: [
          { ...FOOTER_TASK, assigneeId: AUTH_RESPONSE.user.id },
          ...TASKS.slice(1),
        ],
      })

      expect(await dialog.findByRole('button', ADD_LINK)).toBeVisible()
      expect(
        dialog.getByRole('button', { name: 'Видалити зв’язок з WEB-3' }),
      ).toBeVisible()
    })
  })

  describe('real time', () => {
    test('shows a link another tab made', async () => {
      const { dialog, setLinks } = await renderTask({ links: [] })

      await dialog.findByText('Зв’язків немає')

      setLinks([{ type: 'blocks', from: 'WEB-3', to: 'WEB-1' }])

      act(() => {
        fakeSocket.serverConnects()
        fakeSocket.serverEmits(SOCKET_EVENT.TASK_UPDATED, {
          originId: OTHER_TAB_ID,
          projectId: PROJECT.id,
          task: FOOTER_TASK,
        })
      })

      expect(await dialog.findByRole('list', { name: 'Заблоковано' })).toBeVisible()
    })
  })
})
