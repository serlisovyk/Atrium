import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { refocusWindow } from '@shared/testing/refocus-window'
import { WORKSPACE, stubWorkspaceSettingsApi } from '@features/workspaces/testing'

const TRANSFER_BUTTON = 'Передати власність'

const DELETE_BUTTON = 'Видалити простір'

const SETTINGS_LINK = 'Налаштування'

describe('useWorkspace', () => {
  afterEach(() => vi.useRealTimers())

  test('shows the owner sections after the role became owner and the window regained focus', async () => {
    const { setRole } = stubWorkspaceSettingsApi({
      workspace: { ...WORKSPACE, role: 'admin' },
    })

    await renderRoute('/workspaces/ada-lab/settings')

    await screen.findByRole('heading', { level: 1, name: 'Налаштування' })

    expect(screen.queryByRole('button', { name: TRANSFER_BUTTON })).toBeNull()

    setRole('ada-lab', 'owner')
    await refocusWindow()

    expect(
      await screen.findByRole('button', { name: TRANSFER_BUTTON }),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: DELETE_BUTTON })).toBeVisible()
  })

  test('hides the owner sections after the role dropped to admin and the window regained focus', async () => {
    const { setRole } = stubWorkspaceSettingsApi()

    await renderRoute('/workspaces/ada-lab/settings')

    await screen.findByRole('button', { name: TRANSFER_BUTTON })

    setRole('ada-lab', 'admin')
    await refocusWindow()

    await waitFor(() => {
      expect(screen.queryByRole('button', { name: TRANSFER_BUTTON })).toBeNull()
    })

    expect(screen.queryByRole('button', { name: DELETE_BUTTON })).toBeNull()
  })

  test('shows the settings link after the role became admin and the window regained focus', async () => {
    const { setRole } = stubWorkspaceSettingsApi({
      workspace: { ...WORKSPACE, role: 'member' },
    })

    await renderRoute('/workspaces/ada-lab')

    await screen.findByRole('heading', { level: 1, name: 'Огляд' })

    expect(
      screen.queryByRole('link', { name: SETTINGS_LINK, hidden: true }),
    ).toBeNull()

    setRole('ada-lab', 'admin')
    await refocusWindow()

    expect(
      await screen.findByRole('link', { name: SETTINGS_LINK, hidden: true }),
    ).toBeInTheDocument()
  })
})
