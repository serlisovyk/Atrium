import { fireEvent, screen, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { WorkspaceRole } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { fillField } from '@shared/testing/fill-field'
import { stubWorkspaceSettingsApi } from '@shared/testing/stub-workspace-settings-api'
import { WORKSPACE } from '@shared/testing/workspace.fixture'

const WORKSPACE_PATH = '/api/v1/workspaces/ada-lab'

const NAME_LABEL = 'Назва'

const SLUG_LABEL = 'Адреса'

async function renderSettingsPage(role: WorkspaceRole = 'owner') {
  const api = stubWorkspaceSettingsApi({ workspace: { ...WORKSPACE, role } })

  const result = await renderRoute('/w/ada-lab/settings')

  return { ...api, ...result }
}

function getRequestsOfMethod(
  fetchMock: ReturnType<typeof stubWorkspaceSettingsApi>['fetchMock'],
  requestMethod: string,
) {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .filter(({ method }) => method === requestMethod)
}

function save() {
  fireEvent.click(screen.getByRole('button', { name: 'Зберегти' }))
}

describe('SettingsPage', () => {
  test.each(['owner', 'admin'] as const)(
    'shows a %s one heading and the form with the current name and address',
    async (role) => {
      await renderSettingsPage(role)

      expect(
        await screen.findByRole('heading', { level: 1, name: 'Налаштування' }),
      ).toBeVisible()
      expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
      expect(screen.getByLabelText(NAME_LABEL)).toHaveValue('Ada Lab')
      expect(screen.getByLabelText(SLUG_LABEL)).toHaveValue('ada-lab')
    },
  )

  test.each(['member', 'guest'] as const)(
    'shows a %s the not-found screen instead of the settings',
    async (role) => {
      await renderSettingsPage(role)

      expect(
        await screen.findByRole('heading', {
          level: 1,
          name: 'Сторінку не знайдено',
        }),
      ).toBeVisible()
      expect(screen.queryByLabelText(NAME_LABEL)).toBeNull()
      expect(screen.queryByRole('button', { name: 'Зберегти' })).toBeNull()
    },
  )

  test('saves the trimmed name and shows it in the switcher', async () => {
    const { fetchMock } = await renderSettingsPage()

    fillField(NAME_LABEL, '  Ada Research ')
    save()

    await waitFor(() => {
      expect(getRequestsOfMethod(fetchMock, 'PATCH')).toHaveLength(1)
    })

    const [request] = getRequestsOfMethod(fetchMock, 'PATCH')

    expect(new URL(request?.url ?? '').pathname).toBe(WORKSPACE_PATH)
    await expect(request?.json()).resolves.toEqual({
      name: 'Ada Research',
      slug: 'ada-lab',
    })
    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Простори' })).toHaveTextContent(
        'Ada Research',
      )
    })
  })

  test('opens the new address after the slug changed', async () => {
    const { router } = await renderSettingsPage()

    await screen.findByLabelText(SLUG_LABEL)

    fillField(SLUG_LABEL, 'ada-research')
    save()

    await waitFor(() => {
      expect(router.state.location.pathname).toBe('/w/ada-research/settings')
    })

    expect(await screen.findByLabelText(SLUG_LABEL)).toHaveValue('ada-research')
  })

  test('shows a taken address at its field and stays on the page', async () => {
    const api = stubWorkspaceSettingsApi({
      workspace: WORKSPACE,
      takenSlug: 'study-group',
    })

    const { router } = await renderRoute('/w/ada-lab/settings')

    await screen.findByLabelText(SLUG_LABEL)

    fillField(SLUG_LABEL, 'study-group')
    save()

    await waitFor(() => {
      expect(screen.getByLabelText(SLUG_LABEL)).toBeInvalid()
    })

    expect(screen.getByLabelText(SLUG_LABEL)).toHaveAccessibleDescription(
      'Ця адреса вже зайнята',
    )
    expect(screen.getByLabelText(NAME_LABEL)).toBeValid()
    expect(router.state.location.pathname).toBe('/w/ada-lab/settings')
    expect(getRequestsOfMethod(api.fetchMock, 'PATCH')).toHaveLength(1)
  })

  test('stops an invalid address at the field and sends nothing', async () => {
    const { fetchMock } = await renderSettingsPage()

    await screen.findByLabelText(SLUG_LABEL)

    fillField(SLUG_LABEL, 'Ada Lab')
    save()

    await waitFor(() => {
      expect(screen.getByLabelText(SLUG_LABEL)).toBeInvalid()
    })

    expect(screen.getByLabelText(SLUG_LABEL)).toHaveAccessibleDescription(
      'Некоректне значення',
    )
    expect(getRequestsOfMethod(fetchMock, 'PATCH')).toHaveLength(0)
  })
})
