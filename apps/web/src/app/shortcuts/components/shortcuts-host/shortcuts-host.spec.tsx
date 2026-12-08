import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { stubWorkspacesApi } from '@features/workspaces/testing'
import { useSidebarStore } from '../../../layout/sidebar-store'
import { useShortcutsStore } from '../../shortcuts-store'

const WORKSPACE_PATH = '/workspaces/ada-lab'
const MEMBER_PATH = '/workspaces/study-group'

const DIALOG_NAME = 'Гарячі клавіші'

const QUESTION_MARK = { key: '?', code: 'Digit7', shiftKey: true }
const SLASH_ON_UKRAINIAN = { key: ',', code: 'Slash', shiftKey: true }

function press(
  code: string,
  init: KeyboardEventInit = {},
  target: Element = document.body,
) {
  fireEvent.keyDown(target, { code, ...init })
}

function pressSequence(letter: string, init: KeyboardEventInit = {}) {
  press('KeyG', init)
  press(`Key${letter}`, init)
}

async function renderAt(path: string) {
  const { router } = await renderRoute(path)

  return router
}

beforeEach(() => {
  stubMatchMedia(true)
  stubWorkspacesApi()
})

afterEach(() => {
  vi.restoreAllMocks()
  localStorage.clear()
  useSidebarStore.setState({ isCollapsed: false })
  useShortcutsStore.setState({ isDialogOpen: false })
})

describe('ShortcutsHost', () => {
  describe('navigation', () => {
    test.each([
      ['O', `${WORKSPACE_PATH}/members`, WORKSPACE_PATH],
      ['P', WORKSPACE_PATH, `${WORKSPACE_PATH}/projects`],
      ['M', WORKSPACE_PATH, `${WORKSPACE_PATH}/members`],
      ['S', WORKSPACE_PATH, `${WORKSPACE_PATH}/settings`],
      ['L', WORKSPACE_PATH, `${WORKSPACE_PATH}/log`],
    ])('G then %s goes to its screen', async (letter, from, to) => {
      const router = await renderAt(from)

      pressSequence(letter)

      await waitFor(() => expect(router.state.location.pathname).toBe(to))
    })

    test.each(['S', 'L'])('G then %s does nothing for a member', async (letter) => {
      const router = await renderAt(MEMBER_PATH)

      pressSequence(letter)

      expect(router.state.location.pathname).toBe(MEMBER_PATH)
    })

    test('lets a member reach the projects', async () => {
      const router = await renderAt(MEMBER_PATH)

      pressSequence('P')

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(`${MEMBER_PATH}/projects`),
      )
    })

    test('lets a member reach the members', async () => {
      const router = await renderAt(MEMBER_PATH)

      pressSequence('M')

      await waitFor(() =>
        expect(router.state.location.pathname).toBe(`${MEMBER_PATH}/members`),
      )
    })

    test('does nothing when the second key comes after a second', async () => {
      const router = await renderAt(WORKSPACE_PATH)
      const now = Date.now()

      const clock = vi.spyOn(Date, 'now').mockReturnValue(now)

      press('KeyG')

      clock.mockReturnValue(now + 1001)

      press('KeyM')

      expect(router.state.location.pathname).toBe(WORKSPACE_PATH)
    })

    test('does nothing when another key follows G', async () => {
      const router = await renderAt(WORKSPACE_PATH)

      press('KeyG')
      press('KeyX')
      press('KeyM')

      expect(router.state.location.pathname).toBe(WORKSPACE_PATH)
    })

    test('does nothing for the second letter alone', async () => {
      const router = await renderAt(WORKSPACE_PATH)

      press('KeyM')

      expect(router.state.location.pathname).toBe(WORKSPACE_PATH)
    })

    test('does nothing outside a workspace', async () => {
      const router = await renderAt('/account')

      pressSequence('O')

      expect(router.state.location.pathname).toBe('/account')
    })
  })

  describe('ignored keys', () => {
    test.each(['input', 'textarea', 'select'])(
      'does nothing while the focus is in a %s',
      async (tag) => {
        const router = await renderAt(WORKSPACE_PATH)
        const field = document.createElement(tag)

        document.body.append(field)

        press('KeyG', {}, field)
        press('KeyM', {}, field)

        field.remove()

        expect(router.state.location.pathname).toBe(WORKSPACE_PATH)
      },
    )

    test('does nothing in editable content', async () => {
      const router = await renderAt(WORKSPACE_PATH)
      const editor = document.createElement('div')

      editor.setAttribute('contenteditable', 'true')
      document.body.append(editor)

      press('KeyG', {}, editor)
      press('KeyM', {}, editor)

      editor.remove()

      expect(router.state.location.pathname).toBe(WORKSPACE_PATH)
    })

    test.each([{ ctrlKey: true }, { metaKey: true }, { altKey: true }])(
      'does nothing with a modifier held: %o',
      async (modifier) => {
        const router = await renderAt(WORKSPACE_PATH)

        pressSequence('M', modifier)

        expect(router.state.location.pathname).toBe(WORKSPACE_PATH)
      },
    )

    test('does nothing while a dialog is open', async () => {
      const router = await renderAt(WORKSPACE_PATH)
      const dialog = document.createElement('dialog')

      dialog.setAttribute('open', '')
      document.body.append(dialog)

      pressSequence('M')
      fireEvent.keyDown(document.body, QUESTION_MARK)

      dialog.remove()

      expect(router.state.location.pathname).toBe(WORKSPACE_PATH)
      expect(useShortcutsStore.getState().isDialogOpen).toBe(false)
    })

    test('does nothing below the desktop width', async () => {
      stubMatchMedia(false)

      const router = await renderAt(WORKSPACE_PATH)

      pressSequence('M')
      fireEvent.keyDown(document.body, QUESTION_MARK)
      press('KeyB', { ctrlKey: true })

      expect(router.state.location.pathname).toBe(WORKSPACE_PATH)
      expect(useShortcutsStore.getState().isDialogOpen).toBe(false)
      expect(useSidebarStore.getState().isCollapsed).toBe(false)
    })

    test('does nothing on a key held down', async () => {
      const router = await renderAt(WORKSPACE_PATH)

      press('KeyG', { repeat: true })
      press('KeyM')

      expect(router.state.location.pathname).toBe(WORKSPACE_PATH)
    })
  })

  describe('the list', () => {
    test('opens with ? on the Ukrainian layout and lists Ctrl+B', async () => {
      await renderAt(WORKSPACE_PATH)

      fireEvent.keyDown(document.body, QUESTION_MARK)

      const dialog = await screen.findByRole('dialog', { name: DIALOG_NAME })

      expect(within(dialog).getByText('Ctrl+B')).toBeInTheDocument()
      expect(within(dialog).getByText('Навігація')).toBeInTheDocument()
      expect(within(dialog).getByText('Інтерфейс')).toBeInTheDocument()
    })

    test('opens with Shift and the Slash key on the Ukrainian layout, where it types a comma', async () => {
      await renderAt(WORKSPACE_PATH)

      fireEvent.keyDown(document.body, SLASH_ON_UKRAINIAN)

      expect(
        await screen.findByRole('dialog', { name: DIALOG_NAME }),
      ).toBeInTheDocument()
    })

    test('opens outside a workspace and mutes the workspace keys with a note', async () => {
      await renderAt('/account')

      fireEvent.keyDown(document.body, QUESTION_MARK)

      const dialog = await screen.findByRole('dialog', { name: DIALOG_NAME })

      const overview = within(dialog).getByText('Огляд').closest('div')

      expect(within(dialog).getByText('Навігація')).toBeInTheDocument()
      expect(overview).toHaveAttribute('data-muted', 'true')
      expect(overview).toHaveTextContent('У просторі')
      expect(within(dialog).getByText('Учасники').closest('div')).toHaveAttribute(
        'data-muted',
        'true',
      )
      expect(within(dialog).getByText('Проєкти').closest('div')).toHaveAttribute(
        'data-muted',
        'true',
      )
      expect(within(dialog).getAllByText('У просторі')).toHaveLength(4)
      expect(within(dialog).queryByText('Налаштування')).toBeNull()
      expect(within(dialog).queryByText('Журнал')).toBeNull()
    })

    test('does not mute the keys inside a workspace', async () => {
      await renderAt(WORKSPACE_PATH)

      fireEvent.keyDown(document.body, QUESTION_MARK)

      const dialog = await screen.findByRole('dialog', { name: DIALOG_NAME })

      expect(within(dialog).queryByText('У просторі')).toBeNull()
      expect(within(dialog).getByText('Огляд').closest('div')).toHaveAttribute(
        'data-muted',
        'false',
      )
    })

    test('opens from the item of the user menu', async () => {
      await renderAt(WORKSPACE_PATH)

      fireEvent.click(await screen.findByRole('button', { name: 'Ada' }))
      fireEvent.click(screen.getByRole('menuitem', { name: DIALOG_NAME }))

      expect(
        await screen.findByRole('dialog', { name: DIALOG_NAME }),
      ).toBeInTheDocument()
    })

    test('lists the keys of a manager, with settings and log', async () => {
      await renderAt(WORKSPACE_PATH)

      fireEvent.keyDown(document.body, QUESTION_MARK)

      const dialog = await screen.findByRole('dialog', { name: DIALOG_NAME })

      expect(within(dialog).getAllByText('G')).toHaveLength(5)
      expect(within(dialog).getByText('Налаштування')).toBeInTheDocument()
      expect(within(dialog).getByText('Журнал')).toBeInTheDocument()
    })

    test('hides the keys of settings and log from a member', async () => {
      await renderAt(MEMBER_PATH)

      fireEvent.keyDown(document.body, QUESTION_MARK)

      const dialog = await screen.findByRole('dialog', { name: DIALOG_NAME })

      expect(within(dialog).getAllByText('G')).toHaveLength(3)
      expect(within(dialog).queryByText('Налаштування')).toBeNull()
      expect(within(dialog).queryByText('Журнал')).toBeNull()
    })

    test('closes with its button', async () => {
      await renderAt(WORKSPACE_PATH)

      fireEvent.keyDown(document.body, QUESTION_MARK)

      const dialog = await screen.findByRole('dialog', { name: DIALOG_NAME })

      fireEvent.click(within(dialog).getByRole('button', { name: 'Закрити' }))

      await waitFor(() =>
        expect(useShortcutsStore.getState().isDialogOpen).toBe(false),
      )
    })
  })
})
