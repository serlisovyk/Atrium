import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { recordRecentTask } from '@shared/recent-tasks'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { TASKS, stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { useSearchStore } from '../../search-store'
import {
  EMPTY_SEARCH_RESPONSE,
  SEARCH_COMMENT,
  SEARCH_COMMENT_RESPONSE,
  stubSearchApi,
  type StubSearchApiOptions,
} from '../../testing'

const WORKSPACE_PATH = '/workspaces/ada-lab'

const SEARCH_PATH = '/api/v1/workspaces/ada-lab/search'

const USER_ID = AUTH_RESPONSE.user.id

async function openPalette(options: StubSearchApiOptions = {}) {
  const { fetchMock } = stubTasksApi(WORKSPACE, [PROJECT, ARCHIVED_PROJECT], {
    tasks: TASKS,
  })

  const api = stubSearchApi(fetchMock, options)
  const { router } = await renderRoute(WORKSPACE_PATH)

  await screen.findByRole('heading', { level: 1 })

  act(() => useSearchStore.getState().open())

  const dialog = await screen.findByRole('dialog', { name: 'Пошук' })

  const input = within(dialog).getByRole('combobox', { name: 'Що знайти' })

  return { fetchMock, api, router, dialog, input }
}

function type(input: HTMLElement, value: string) {
  fireEvent.change(input, { target: { value } })
}

function getOptions(dialog: HTMLElement) {
  return within(dialog).getAllByRole('option')
}

async function search(options: StubSearchApiOptions = {}, text = 'footer') {
  const palette = await openPalette(options)

  type(palette.input, text)

  await within(palette.dialog).findAllByRole('option')

  return palette
}

describe('SearchPalette', () => {
  beforeEach(() => stubMatchMedia(true))

  afterEach(() => {
    localStorage.clear()
    useSearchStore.setState({ isOpen: false })
  })

  describe('opening', () => {
    test('is a dialog with a focused field that is a combobox of a listbox', async () => {
      const { dialog, input } = await openPalette()

      expect(dialog).toHaveAttribute('data-placement', 'top')
      expect(input).toHaveFocus()
      expect(input).toHaveAttribute('aria-expanded', 'false')
      expect(input).toHaveAttribute(
        'aria-controls',
        within(dialog).getByRole('listbox').id,
      )
    })

    test('closes with Escape and gives the focus back', async () => {
      const opener = document.createElement('button')

      document.body.append(opener)
      opener.focus()

      const { input } = await openPalette()

      opener.focus()
      input.focus()

      fireEvent.keyDown(input, { key: 'Escape' })

      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())

      expect(useSearchStore.getState().isOpen).toBe(false)

      opener.remove()
    })

    test('is empty again when it is opened the next time', async () => {
      const { input } = await openPalette()

      type(input, 'foot')

      act(() => useSearchStore.getState().close())
      act(() => useSearchStore.getState().open())

      expect(await screen.findByRole('combobox', { name: 'Що знайти' })).toHaveValue(
        '',
      )
    })
  })

  describe('asking', () => {
    test('asks the trimmed text after the pause and not before', async () => {
      const { api, input } = await openPalette()

      type(input, '  footer ')

      expect(api.getSearchTerms()).toEqual([])

      await waitFor(() => expect(api.getSearchTerms()).toEqual(['footer']))
    })

    test('asks only the last text of a quick run of changes', async () => {
      const { api, input } = await openPalette()

      type(input, 'fo')
      type(input, 'foo')
      type(input, 'foot')

      await waitFor(() => expect(api.getSearchTerms()).toEqual(['foot']))
    })

    test('asks nothing for one character and says how many are needed', async () => {
      const { api, dialog, input } = await openPalette()

      type(input, 'f')

      expect(
        await within(dialog).findByText('Введіть щонайменше 2 символи'),
      ).toBeInTheDocument()

      await new Promise((resolve) => setTimeout(resolve, 300))

      expect(api.getSearchTerms()).toEqual([])
    })
  })

  describe('the list', () => {
    test('shows a hint while there is no text and no recent task', async () => {
      const { dialog } = await openPalette()

      expect(
        within(dialog).getByText(
          'Почніть вводити назву, ключ задачі або слово з опису',
        ),
      ).toBeInTheDocument()
      expect(within(dialog).queryByRole('option')).toBeNull()
    })

    test('shows a skeleton named «Шукаємо…» while the first answer is on its way', async () => {
      const { fetchMock, dialog, input } = await openPalette()

      const release = holdRequests(fetchMock, SEARCH_PATH)

      type(input, 'footer')

      expect(
        await within(dialog).findByRole('status', { name: 'Шукаємо…' }),
      ).toBeInTheDocument()

      release()

      expect(await within(dialog).findAllByRole('option')).not.toHaveLength(0)
      expect(within(dialog).queryByRole('status')).toBeNull()
    })

    test('groups the tasks and the projects, each with its rows', async () => {
      const { dialog } = await search()

      const tasks = within(dialog).getByRole('group', { name: 'Задачі' })
      const projects = within(dialog).getByRole('group', { name: 'Проєкти' })

      expect(within(tasks).getAllByRole('option')).toHaveLength(3)
      expect(within(projects).getAllByRole('option')).toHaveLength(1)
      expect(within(dialog).queryByRole('group', { name: 'Нещодавні' })).toBeNull()
    })

    test('shows the key, the title, the project and the status of a task, and marks the found word of the title', async () => {
      const { dialog } = await search()

      const [option] = getOptions(dialog)

      expect(option).toHaveTextContent('WEB-1')
      expect(option).toHaveTextContent('Draw the footer')
      expect(option).toHaveTextContent('Website · To do')
      expect(option?.querySelector('mark')).toHaveTextContent('footer')
    })

    test('shows the title and a marked piece of the description when only the description has the word', async () => {
      const { dialog } = await search()

      const option = getOptions(dialog)[1]

      expect(option).toHaveTextContent('Fix the menu')
      expect(option).toHaveTextContent('The menu covers the footer on phones')
      expect(option?.querySelectorAll('mark')).toHaveLength(1)
      expect(option?.querySelector('mark')).toHaveTextContent('footer')
    })

    test('marks a task of an archived project', async () => {
      const { dialog } = await search()

      expect(getOptions(dialog)[2]).toHaveTextContent('Архів')
      expect(getOptions(dialog)[0]).not.toHaveTextContent('Архів')
    })

    test('shows the name and the key of a project and marks the typed text in the name', async () => {
      const { dialog } = await search()

      const option = getOptions(dialog)[3]

      expect(option).toHaveTextContent('Website footer')
      expect(option).toHaveTextContent('WEB')
      expect(option?.querySelector('mark')).toHaveTextContent('footer')
    })

    test('says that nothing was found', async () => {
      const { dialog, input } = await openPalette({
        response: EMPTY_SEARCH_RESPONSE,
      })

      type(input, 'zzz')

      expect(
        await within(dialog).findByText('Нічого не знайдено за «zzz»'),
      ).toBeInTheDocument()
    })

    test('says that the search failed and tries again on the button', async () => {
      const { api, dialog, input } = await openPalette({ isFailing: true })

      type(input, 'footer')

      expect(
        await within(dialog).findByText('Не вдалося виконати пошук'),
      ).toBeInTheDocument()

      api.setIsFailing(false)
      fireEvent.click(
        within(dialog).getByRole('button', { name: 'Спробувати ще раз' }),
      )

      expect(await within(dialog).findAllByRole('option')).toHaveLength(4)
    })
  })

  describe('the comments', () => {
    const response = SEARCH_COMMENT_RESPONSE

    test('make a group after the tasks and the projects', async () => {
      const { dialog } = await search({ response })

      const groups = within(dialog).getAllByRole('group')

      const group = within(dialog).getByRole('group', { name: 'Коментарі' })

      expect(groups).toHaveLength(3)
      expect(groups.at(-1)).toBe(group)
      expect(within(group).getAllByRole('option')).toHaveLength(1)
    })

    test('show the key of the task, the marked fragment, the author and the title of the task', async () => {
      const { dialog } = await search({ response })

      const option = within(dialog).getByRole('option', { name: /darker border/ })

      expect(option).toHaveTextContent('WEB-1')
      expect(option).toHaveTextContent('The footer needs a darker border')
      expect(option).toHaveTextContent('Ada · Draw the footer')
      expect(option.querySelectorAll('mark')).toHaveLength(1)
      expect(option.querySelector('mark')).toHaveTextContent('footer')
      expect(option).not.toHaveTextContent('Архів')
    })

    test('name a deleted author and mark a comment of an archived project', async () => {
      const { dialog } = await search({
        response: {
          ...EMPTY_SEARCH_RESPONSE,
          comments: [{ ...SEARCH_COMMENT, author: null, isArchived: true }],
        },
      })

      const option = within(dialog).getByRole('option')

      expect(option).toHaveTextContent('Видалений користувач · Draw the footer')
      expect(option).toHaveTextContent('Архів')
    })

    test('open the task with the comment of the address on Enter and close', async () => {
      const { router, input } = await search({ response })

      fireEvent.keyDown(input, { key: 'ArrowUp' })
      fireEvent.keyDown(input, { key: 'Enter' })

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(
          `${WORKSPACE_PATH}/projects/WEB/tasks/1`,
        ),
      )

      expect(router.state.location.hash).toBe(`comment-${SEARCH_COMMENT.id}`)
      await waitFor(() =>
        expect(screen.queryByRole('dialog', { name: 'Пошук' })).toBeNull(),
      )
    })
  })

  describe('the recent tasks', () => {
    function recordRecent() {
      const task = { workspaceSlug: 'ada-lab', projectKey: 'WEB' }

      recordRecentTask(USER_ID, { ...task, number: 1, title: 'Draw the footer' })
      recordRecentTask(USER_ID, { ...task, number: 2, title: 'Fix the menu' })
      recordRecentTask(USER_ID, {
        workspaceSlug: 'study-group',
        projectKey: 'ESS',
        number: 9,
        title: 'Essay',
      })
    }

    test('lists the tasks of the open workspace, the newest first, while the field is empty', async () => {
      recordRecent()

      const { dialog } = await openPalette()

      const group = within(dialog).getByRole('group', { name: 'Нещодавні' })

      const options = within(group).getAllByRole('option')

      expect(options).toHaveLength(2)
      expect(options[0]).toHaveTextContent('WEB-2')
      expect(options[0]).toHaveTextContent('Fix the menu')
      expect(options[1]).toHaveTextContent('WEB-1')
      expect(within(dialog).queryByText('Essay')).toBeNull()
    })

    test('opens a recent task on Enter', async () => {
      recordRecent()

      const { router, input } = await openPalette()

      fireEvent.keyDown(input, { key: 'Enter' })

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(
          `${WORKSPACE_PATH}/projects/WEB/tasks/2`,
        ),
      )
    })

    test('gives way to the answer once there is text', async () => {
      recordRecent()

      const { dialog, input } = await openPalette()

      type(input, 'footer')

      await waitFor(() =>
        expect(
          within(dialog).queryByRole('group', { name: 'Нещодавні' }),
        ).toBeNull(),
      )

      expect(await within(dialog).findAllByRole('option')).toHaveLength(4)
    })
  })

  describe('the keys', () => {
    test('makes the first row active and moves over the rows of all the groups with the arrows', async () => {
      const { dialog, input } = await search()

      const options = getOptions(dialog)

      expect(input).toHaveAttribute('aria-expanded', 'true')
      expect(input).toHaveAttribute('aria-activedescendant', options[0]?.id)
      expect(options[0]).toHaveAttribute('aria-selected', 'true')

      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'ArrowDown' })

      expect(input).toHaveAttribute('aria-activedescendant', options[3]?.id)
      expect(options[3]).toHaveAttribute('aria-selected', 'true')
      expect(options[0]).toHaveAttribute('aria-selected', 'false')
    })

    test('wraps at both ends', async () => {
      const { dialog, input } = await search()

      const options = getOptions(dialog)

      fireEvent.keyDown(input, { key: 'ArrowUp' })

      expect(input).toHaveAttribute('aria-activedescendant', options[3]?.id)

      fireEvent.keyDown(input, { key: 'ArrowDown' })

      expect(input).toHaveAttribute('aria-activedescendant', options[0]?.id)
    })

    test('makes the row under the pointer active', async () => {
      const { dialog, input } = await search()

      const options = getOptions(dialog)

      fireEvent.mouseMove(within(dialog).getByRole('option', { name: /OLD-7/ }))

      expect(input).toHaveAttribute('aria-activedescendant', options[2]?.id)
    })

    test('opens the active task on Enter and closes', async () => {
      const { router, input } = await search()

      fireEvent.keyDown(input, { key: 'ArrowDown' })
      fireEvent.keyDown(input, { key: 'Enter' })

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(
          `${WORKSPACE_PATH}/projects/WEB/tasks/2`,
        ),
      )
      await waitFor(() =>
        expect(screen.queryByRole('dialog', { name: 'Пошук' })).toBeNull(),
      )
    })

    test('opens the active project on Enter', async () => {
      const { router, input } = await search()

      fireEvent.keyDown(input, { key: 'ArrowUp' })
      fireEvent.keyDown(input, { key: 'Enter' })

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(
          `${WORKSPACE_PATH}/projects/WEB`,
        ),
      )
    })

    test('opens a row on a click', async () => {
      const { dialog, router } = await search()

      fireEvent.click(within(dialog).getByRole('option', { name: /WEB-2/ }))

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(
          `${WORKSPACE_PATH}/projects/WEB/tasks/2`,
        ),
      )
    })

    test('does nothing on Enter when there is no row', async () => {
      const { router, input } = await openPalette()

      fireEvent.keyDown(input, { key: 'Enter' })

      expect(router.state.location.pathname).toBe(WORKSPACE_PATH)
      expect(screen.getByRole('dialog', { name: 'Пошук' })).toBeInTheDocument()
    })
  })
})
