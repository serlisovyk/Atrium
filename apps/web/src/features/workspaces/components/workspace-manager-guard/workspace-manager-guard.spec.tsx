import { screen, waitFor } from '@testing-library/react'
import { afterEach, describe, expect, test, vi } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { refocusWindow } from '@shared/testing/refocus-window'
import { WORKSPACE, stubWorkspaceSettingsApi } from '@features/workspaces/testing'

afterEach(() => vi.useRealTimers())

describe('WorkspaceManagerGuard', () => {
  test.each(['settings', 'log'])(
    'sends the member to the overview from the %s when the role dropped to member',
    async (page) => {
      const { setRole } = stubWorkspaceSettingsApi()

      const { router } = await renderRoute(`/workspaces/ada-lab/${page}`)

      await screen.findByRole('heading', { level: 1 })

      setRole('ada-lab', 'member')
      await refocusWindow()

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Огляд' }),
      ).toBeVisible()
      expect(router.state.location.pathname).toBe('/workspaces/ada-lab')
    },
  )

  test('keeps an admin on the settings when the role changes to owner', async () => {
    const { setRole } = stubWorkspaceSettingsApi({
      workspace: { ...WORKSPACE, role: 'admin' },
    })

    const { router } = await renderRoute('/workspaces/ada-lab/settings')

    await screen.findByRole('heading', { level: 1, name: 'Налаштування' })

    setRole('ada-lab', 'owner')
    await refocusWindow()

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Видалити простір' })).toBeVisible()
    })

    expect(router.state.location.pathname).toBe('/workspaces/ada-lab/settings')
  })
})
