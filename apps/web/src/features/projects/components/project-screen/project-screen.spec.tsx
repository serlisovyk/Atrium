import { act, fireEvent, screen, within } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { SOCKET_EVENT, type Project, type Workspace } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fakeSocket } from '@shared/testing/fake-socket'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { AUTH_RESPONSE } from '@features/auth/testing'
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
            { id: AUTH_RESPONSE.user.id, name: AUTH_RESPONSE.user.name },
            { id: '6e5b4a8b-0f4c-4e5d-9b4f-4acd0e5c4f01', name: 'Person 1' },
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
