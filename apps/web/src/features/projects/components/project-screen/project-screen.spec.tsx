import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, type Project, type Workspace } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { countRequests } from '@shared/testing/count-requests'
import { fakeSocket } from '@shared/testing/fake-socket'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { AUTH_RESPONSE } from '@features/auth/testing'
import {
  SAVED_PROJECT_ITEM,
  createSavedApi,
  stubSavedAlongside,
} from '@features/saved/testing'
import { stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { ARCHIVED_PROJECT, PROJECT, SECOND_PROJECT } from '../../testing'

const INFO_BUTTON = { name: 'Опис проєкту' }

const MARKDOWN_PROJECT: Project = {
  ...PROJECT,
  description: 'The **public** site',
}

async function openProject(
  project: Project = PROJECT,
  workspace: Workspace = WORKSPACE,
) {
  stubTasksApi(workspace, [project], { tasks: [] })

  await renderRoute(`/workspaces/ada-lab/projects/${project.key}`)

  await screen.findByRole('heading', { level: 1, name: project.name })
}

const PROJECT_PATH = '/api/v1/workspaces/ada-lab/projects/WEB'

async function openSavedProject(
  saved: ReturnType<typeof createSavedApi>,
  project: Project = PROJECT,
) {
  const { fetchMock } = stubTasksApi(WORKSPACE, [project], {
    tasks: [],
    isProjectSaved: saved.isProjectSaved,
  })

  const savedFetchMock = stubSavedAlongside(fetchMock, saved)

  await renderRoute(`/workspaces/ada-lab/projects/${project.key}`)

  await screen.findByRole('heading', { level: 1, name: project.name })

  return savedFetchMock
}

function follows(first: Element, second: Element) {
  return Boolean(
    first.compareDocumentPosition(second) & Node.DOCUMENT_POSITION_FOLLOWING,
  )
}

beforeEach(() => stubMatchMedia(true))

describe('ProjectScreen header', () => {
  describe('the description', () => {
    test('has no ℹ button when the description is empty', async () => {
      await openProject(SECOND_PROJECT)

      expect(screen.queryByRole('button', INFO_BUTTON)).not.toBeInTheDocument()
    })

    test('opens from the ℹ button as a popover with the rendered markdown', async () => {
      await openProject(MARKDOWN_PROJECT)
      const button = screen.getByRole('button', INFO_BUTTON)

      expect(button).toHaveAttribute('aria-expanded', 'false')

      // The click is handled here, not by the native popovertarget (it would toggle back).
      const isNotPrevented = fireEvent.click(button)

      expect(isNotPrevented).toBe(false)

      const panel = screen.getByRole('region', { ...INFO_BUTTON, hidden: true })

      expect(button).toHaveAttribute('aria-expanded', 'true')
      expect(panel).toHaveAttribute('data-popover-open')
      expect(panel).toHaveTextContent('The public site')
      expect(within(panel).getByText('public').tagName).toBe('STRONG')
    })

    test('a second click closes it', async () => {
      await openProject()
      const button = screen.getByRole('button', INFO_BUTTON)

      fireEvent.click(button)
      fireEvent.click(button)

      expect(button).toHaveAttribute('aria-expanded', 'false')
    })

    test('moves the focus into the popover, and Escape closes it and returns the focus to the button', async () => {
      await openProject()
      const button = screen.getByRole('button', INFO_BUTTON)

      fireEvent.click(button)

      const panel = screen.getByRole('region', { ...INFO_BUTTON, hidden: true })

      expect(panel).toHaveFocus()

      fireEvent.keyDown(panel, { key: 'Escape' })

      expect(button).toHaveAttribute('aria-expanded', 'false')
      expect(button).toHaveFocus()
    })
  })

  describe('the actions', () => {
    test('stand on the right in the order presence, view switcher, analytics, gear, «Нова задача»', async () => {
      await openProject()
      act(() => fakeSocket.serverConnects())
      act(() =>
        fakeSocket.serverEmits(SOCKET_EVENT.PROJECT_PRESENCE, {
          projectId: PROJECT.id,
          users: [
            {
              id: AUTH_RESPONSE.user.id,
              name: AUTH_RESPONSE.user.name,
              avatarUrl: null,
            },
            {
              id: '6e5b4a8b-0f4c-4e5d-9b4f-4acd0e5c4f01',
              name: 'Person 1',
              avatarUrl: null,
            },
          ],
        }),
      )

      const presence = await screen.findByRole('group', {
        name: /^Зараз у проєкті/,
      })
      const switcher = screen.getByRole('radiogroup', { name: 'Вигляд проєкту' })
      const analytics = screen.getByRole('link', { name: 'Аналітика' })
      const gear = screen.getByRole('link', { name: 'Налаштування проєкту' })
      const create = screen.getByRole('button', { name: 'Нова задача' })

      expect(follows(presence, switcher)).toBe(true)
      expect(follows(switcher, analytics)).toBe(true)
      expect(follows(analytics, gear)).toBe(true)
      expect(follows(gear, create)).toBe(true)
    })

    test('have an «Аналітика» link to the analytics page of the project', async () => {
      await openProject()

      expect(screen.getByRole('link', { name: 'Аналітика' })).toHaveAttribute(
        'href',
        '/workspaces/ada-lab/projects/WEB/analytics',
      )
    })

    test.each(['member', 'guest'] as const)(
      'have the «Аналітика» link for a %s, who has no gear',
      async (role) => {
        await openProject(PROJECT, { ...WORKSPACE, role })

        expect(screen.getByRole('link', { name: 'Аналітика' })).toBeVisible()
      },
    )

    test('come after the title, the key and the ℹ button', async () => {
      await openProject()

      const title = screen.getByRole('heading', { level: 1 })
      const info = screen.getByRole('button', INFO_BUTTON)
      const switcher = screen.getByRole('radiogroup', { name: 'Вигляд проєкту' })

      expect(follows(title, info)).toBe(true)
      expect(follows(info, switcher)).toBe(true)
    })
  })

  describe('an archived project', () => {
    test('shows the banner right after the header and no «Нова задача»', async () => {
      await openProject(ARCHIVED_PROJECT)

      const banner = screen.getByText('Архів, тільки читання')

      expect(
        follows(screen.getByRole('radiogroup', { name: 'Вигляд проєкту' }), banner),
      ).toBe(true)
      expect(
        screen.queryByRole('button', { name: 'Нова задача' }),
      ).not.toBeInTheDocument()
    })
  })
})

describe('ProjectScreen star', () => {
  test('saves the project: it is pressed at once and stays pressed after the refresh', async () => {
    const saved = createSavedApi()
    const fetchMock = await openSavedProject(saved)

    const star = screen.getByRole('button', { name: 'Зберегти' })

    expect(star).toHaveAttribute('aria-pressed', 'false')

    const loaded = countRequests(fetchMock, PROJECT_PATH)

    fireEvent.click(star)

    expect(
      await screen.findByRole('button', { name: 'Прибрати зі збереженого' }),
    ).toHaveAttribute('aria-pressed', 'true')
    await waitFor(() =>
      expect(countRequests(fetchMock, PROJECT_PATH)).toBeGreaterThan(loaded),
    )

    expect(saved.writes).toEqual([`PUT projects/${PROJECT.id}`])
    expect(
      screen.getByRole('button', { name: 'Прибрати зі збереженого' }),
    ).toHaveAttribute('aria-pressed', 'true')
  })

  test('removes a saved project on the second press', async () => {
    const saved = createSavedApi([SAVED_PROJECT_ITEM])

    await openSavedProject(saved)

    fireEvent.click(
      await screen.findByRole('button', { name: 'Прибрати зі збереженого' }),
    )

    expect(await screen.findByRole('button', { name: 'Зберегти' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
    await waitFor(() =>
      expect(saved.writes).toEqual([`DELETE projects/${PROJECT.id}`]),
    )
  })

  test('is in the header of an archived project too', async () => {
    await openSavedProject(createSavedApi(), ARCHIVED_PROJECT)

    expect(screen.getByRole('button', { name: 'Зберегти' })).toBeVisible()
  })

  test('flips back and shows a toast when the server fails', async () => {
    const saved = createSavedApi()

    await openSavedProject(saved)

    saved.failWrites(true)

    fireEvent.click(screen.getByRole('button', { name: 'Зберегти' }))

    expect(await screen.findByText('Не вдалося зберегти')).toBeVisible()
    expect(await screen.findByRole('button', { name: 'Зберегти' })).toHaveAttribute(
      'aria-pressed',
      'false',
    )
  })
})
