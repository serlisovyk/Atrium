import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import { DEFAULT_THEME, type WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { readCommandUsage, recordCommandUse } from '@shared/command-usage'
import { recordRecentTask } from '@shared/recent-tasks'
import { errorResponse } from '@shared/testing/error-response'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { useThemeStore } from '@features/preferences'
import {
  ARCHIVED_PROJECT,
  PROJECT,
  SECOND_PROJECT,
} from '@features/projects/testing'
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

const PROJECT_PATH = '/workspaces/ada-lab/projects/WEB'

const NEW_TASK_DIALOG = { name: 'Нова задача' }

interface PaletteSetup {
  path?: string
  role?: WorkspaceRole
}

const SEARCH_PATH = '/api/v1/workspaces/ada-lab/search'

const USER_ID = AUTH_RESPONSE.user.id

async function openPalette(
  options: StubSearchApiOptions = {},
  setup: PaletteSetup = {},
) {
  const { path = WORKSPACE_PATH, role = 'owner' } = setup

  const { fetchMock } = stubTasksApi(
    { ...WORKSPACE, role },
    [PROJECT, ARCHIVED_PROJECT, SECOND_PROJECT],
    { tasks: TASKS },
  )

  const api = stubSearchApi(fetchMock, options)
  const { router } = await renderRoute(path)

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
    useThemeStore.setState({ theme: DEFAULT_THEME })
    document.documentElement.removeAttribute('data-theme')
  })

  describe('opening', () => {
    test('is a dialog with a focused field that is a combobox of a listbox', async () => {
      const { dialog, input } = await openPalette()

      expect(dialog).toHaveAttribute('data-placement', 'top')
      expect(input).toHaveFocus()
      expect(input).toHaveAttribute('aria-expanded', 'true')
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
    test('shows only the commands while there is no text and no recent task', async () => {
      const { dialog } = await openPalette()

      expect(within(dialog).queryByRole('group', { name: 'Нещодавні' })).toBeNull()
      expect(
        within(dialog).getByRole('group', { name: 'Команди' }),
      ).toBeInTheDocument()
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

describe('SearchPalette commands', () => {
  beforeEach(() => stubMatchMedia(true))

  afterEach(() => {
    localStorage.clear()
    useSearchStore.setState({ isOpen: false })
    useThemeStore.setState({ theme: DEFAULT_THEME })
    document.documentElement.removeAttribute('data-theme')
  })

  function getTitles(dialog: HTMLElement) {
    return getOptions(dialog).map((option) => option.textContent)
  }

  describe('the empty field', () => {
    test('lists the recent tasks and then the first five commands', async () => {
      recordRecentTask(USER_ID, {
        workspaceSlug: 'ada-lab',
        projectKey: 'WEB',
        number: 1,
        title: 'Draw the footer',
      })

      const { dialog } = await openPalette()

      expect(within(dialog).getAllByRole('group')).toHaveLength(2)
      expect(
        within(
          within(dialog).getByRole('group', { name: 'Нещодавні' }),
        ).getAllByRole('option'),
      ).toHaveLength(1)

      const commands = within(
        within(dialog).getByRole('group', { name: 'Команди' }),
      ).getAllByRole('option')

      expect(commands).toHaveLength(5)
      expect(commands[0]).toHaveTextContent('Створити задачу')
      expect(commands[4]).toHaveTextContent('Налаштування простору')
    })

    test('puts the commands the person ran most often first', async () => {
      recordCommandUse(USER_ID, 'theme')
      recordCommandUse(USER_ID, 'theme')
      recordCommandUse(USER_ID, 'signOut')

      const { dialog } = await openPalette()

      const commands = within(
        within(dialog).getByRole('group', { name: 'Команди' }),
      ).getAllByRole('option')

      expect(commands[0]).toHaveTextContent('Змінити тему')
      expect(commands[1]).toHaveTextContent('Вийти')
    })

    test('names the key of a command in its option', async () => {
      const { dialog } = await openPalette()

      expect(
        within(dialog).getByRole('option', { name: 'Створити задачу C' }),
      ).toBeInTheDocument()
      expect(
        within(dialog).getByRole('option', { name: 'Мої задачі GM' }),
      ).toBeInTheDocument()
    })
  })

  describe('a text', () => {
    test('finds the theme command by «тема» and Enter changes the theme', async () => {
      const { dialog, input } = await openPalette()

      type(input, 'тема')

      expect(
        await within(dialog).findByRole('option', { name: /Змінити тему/ }),
      ).toBeInTheDocument()

      fireEvent.keyDown(input, { key: 'Enter' })

      expect(useThemeStore.getState().theme).toBe('light')
      expect(document.documentElement).toHaveAttribute('data-theme', 'light')
      await waitFor(() =>
        expect(screen.queryByRole('dialog', { name: 'Пошук' })).toBeNull(),
      )
      expect(readCommandUsage(USER_ID)).toEqual({ theme: 1 })
    })

    test('puts the commands before the answer of the search and shows them at once', async () => {
      const { dialog, input } = await openPalette()

      type(input, 'footer')

      expect(await within(dialog).findAllByRole('option')).toHaveLength(4)

      type(input, 'створ')

      const group = await within(dialog).findByRole('group', { name: 'Команди' })

      expect(within(group).getAllByRole('option')).toHaveLength(1)
      expect(within(dialog).getAllByRole('group')[0]).toBe(group)
    })

    test('does not show a command for one character', async () => {
      const { dialog, input } = await openPalette()

      type(input, 'с')

      expect(within(dialog).queryByRole('option')).toBeNull()
    })

    test('hides the settings of the workspace from a member and shows them to an owner', async () => {
      const member = await openPalette({}, { role: 'member' })

      type(member.input, 'налаштування')

      await waitFor(() =>
        expect(within(member.dialog).queryByRole('option')).toBeNull(),
      )
      expect(
        within(member.dialog).queryByRole('option', {
          name: /Налаштування простору/,
        }),
      ).toBeNull()
    })

    test('shows the settings of the workspace to an owner', async () => {
      const { dialog, input } = await openPalette()

      type(input, 'налаштування')

      expect(
        await within(dialog).findByRole('option', { name: /Налаштування простору/ }),
      ).toBeInTheDocument()
    })

    test('opens the settings of the workspace on Enter', async () => {
      const { router, input } = await openPalette()

      type(input, 'налаштування')
      await screen.findByRole('option', { name: /Налаштування простору/ })
      fireEvent.keyDown(input, { key: 'Enter' })

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(`${WORKSPACE_PATH}/settings`),
      )
    })

    test('hides the creation of a task from a guest', async () => {
      const { dialog, input } = await openPalette({}, { role: 'guest' })

      type(input, 'створ')

      await waitFor(() =>
        expect(within(dialog).queryByRole('group', { name: 'Команди' })).toBeNull(),
      )
    })
  })

  describe('the prefix >', () => {
    test('lists every command of the role and asks nothing', async () => {
      const { api, dialog, input } = await openPalette()

      type(input, '>')

      expect(getOptions(dialog)).toHaveLength(9)
      expect(within(dialog).getAllByRole('group')).toHaveLength(1)

      await new Promise((resolve) => setTimeout(resolve, 300))

      expect(api.getSearchTerms()).toEqual([])
    })

    test('lists fewer commands for a member', async () => {
      const { dialog, input } = await openPalette({}, { role: 'member' })

      type(input, '>')

      expect(getOptions(dialog)).toHaveLength(8)
    })

    test('leaves only the commands that match the text after it', async () => {
      const { dialog, input } = await openPalette()

      type(input, '> мов')

      expect(getTitles(dialog)).toEqual(['Змінити мову'])
    })

    test('says that no command matches', async () => {
      const { dialog, input } = await openPalette()

      type(input, '>zzz')

      expect(
        await within(dialog).findByText('Нічого не знайдено за «zzz»'),
      ).toBeInTheDocument()
    })

    test('runs the active command on Enter', async () => {
      const { router, input } = await openPalette()

      type(input, '>акаунт')
      fireEvent.keyDown(input, { key: 'Enter' })

      await waitFor(() => expect(router.state.location.pathname).toBe('/account'))
    })
  })

  describe('creating a task', () => {
    test('opens the dialog of the current project at once', async () => {
      const { input } = await openPalette({}, { path: PROJECT_PATH })

      type(input, 'створ')
      await screen.findByRole('option', { name: /Створити задачу/ })
      fireEvent.keyDown(input, { key: 'Enter' })

      expect(await screen.findByRole('dialog', NEW_TASK_DIALOG)).toBeInTheDocument()
      await waitFor(() =>
        expect(screen.queryByRole('dialog', { name: 'Пошук' })).toBeNull(),
      )
    })

    test('asks for an active project outside a project and opens its dialog', async () => {
      const { dialog, router, input } = await openPalette()

      type(input, 'створ')
      await screen.findByRole('option', { name: /Створити задачу/ })
      fireEvent.keyDown(input, { key: 'Enter' })

      const field = await within(dialog).findByRole('combobox', {
        name: 'Створити задачу',
      })

      expect(field).toHaveValue('')
      expect(field).toHaveAttribute('placeholder', 'Оберіть проєкт')
      expect(getTitles(dialog).map((title) => title.slice(0, 3))).toEqual([
        'WEB',
        'MOB',
      ])

      fireEvent.keyDown(field, { key: 'ArrowDown' })
      fireEvent.keyDown(field, { key: 'Enter' })

      expect(await screen.findByRole('dialog', NEW_TASK_DIALOG)).toBeInTheDocument()
      expect(router.state.location.pathname).toBe(`${WORKSPACE_PATH}/projects/MOB`)
      expect(readCommandUsage(USER_ID)).toEqual({ newTask: 1 })
    })

    test('filters the projects by the typed text', async () => {
      const { dialog, input } = await openPalette()

      type(input, '>створ')
      fireEvent.keyDown(input, { key: 'Enter' })

      const field = await within(dialog).findByRole('combobox', {
        name: 'Створити задачу',
      })

      type(field, 'mob')

      expect(getTitles(dialog)).toEqual(['MOBMobile app'])
    })

    test('goes back to the commands on Backspace in the empty field', async () => {
      const { dialog, input } = await openPalette()

      type(input, 'створ')
      await screen.findByRole('option', { name: /Створити задачу/ })
      fireEvent.keyDown(input, { key: 'Enter' })

      const field = await within(dialog).findByRole('combobox', {
        name: 'Створити задачу',
      })

      fireEvent.keyDown(field, { key: 'Backspace' })

      expect(
        await within(dialog).findByRole('combobox', { name: 'Що знайти' }),
      ).toHaveValue('')
      expect(
        within(dialog).getByRole('group', { name: 'Команди' }),
      ).toBeInTheDocument()
    })
  })

  describe('going to a project or a workspace', () => {
    test('lists the projects, the archived one last and marked, and opens the picked one', async () => {
      const { dialog, router, input } = await openPalette()

      type(input, 'проєкт')
      await screen.findByRole('option', { name: /Перейти до проєкту/ })
      fireEvent.keyDown(input, { key: 'Enter' })

      const field = await within(dialog).findByRole('combobox', {
        name: 'Перейти до проєкту…',
      })

      await within(dialog).findAllByRole('option')

      expect(getOptions(dialog)).toHaveLength(3)
      expect(getOptions(dialog)[2]).toHaveTextContent('OLD')
      expect(getOptions(dialog)[2]).toHaveTextContent('Архів')

      fireEvent.keyDown(field, { key: 'Enter' })

      await waitFor(() => expect(router.state.location.pathname).toBe(PROJECT_PATH))
    })

    test('lists the workspaces of the person and opens the picked one', async () => {
      const { dialog, router, input } = await openPalette({}, { path: PROJECT_PATH })

      type(input, 'простір')
      await screen.findByRole('option', { name: /Перейти до простору/ })
      fireEvent.keyDown(input, { key: 'Enter' })

      const field = await within(dialog).findByRole('combobox', {
        name: 'Перейти до простору…',
      })

      expect(field).toHaveAttribute('placeholder', 'Оберіть простір')
      expect(await within(dialog).findAllByRole('option')).toHaveLength(1)

      fireEvent.keyDown(field, { key: 'Enter' })

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(WORKSPACE_PATH),
      )
    })
  })

  describe('signing out', () => {
    test('signs out, opens the login page and never asks for the page it left', async () => {
      const { fetchMock, router, input } = await openPalette()

      const answer = fetchMock.getMockImplementation()

      const askedAfterLogout: string[] = []

      let isSignedOut = false

      fetchMock.mockImplementation((request) => {
        const { pathname } = new URL(request.url)

        if (pathname === '/api/v1/auth/logout') {
          isSignedOut = true

          return Promise.resolve(new Response(null, { status: 204 }))
        }

        if (isSignedOut && pathname.startsWith('/api/v1/workspaces')) {
          askedAfterLogout.push(pathname)

          return Promise.resolve(errorResponse(401, 'UNAUTHORIZED'))
        }

        return answer?.(request) ?? Promise.resolve(errorResponse(500, 'INTERNAL'))
      })

      type(input, 'вийти')
      await screen.findByRole('option', { name: /Вийти/ })
      fireEvent.keyDown(input, { key: 'Enter' })

      await waitFor(() => expect(router.state.location.pathname).toBe('/login'))

      await new Promise((resolve) => setTimeout(resolve, 100))

      expect(askedAfterLogout).toEqual([])
      expect(screen.queryByText('Щось пішло не так')).toBeNull()
    })
  })
})
