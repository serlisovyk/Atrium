import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { chooseFile } from '@shared/testing/choose-file'
import { stubXhr } from '@shared/testing/stub-xhr'
import {
  ICON_URL,
  WORKSPACE,
  stubWorkspaceSettingsApi,
} from '@features/workspaces/testing'

const ICON_PATH = '/api/v1/workspaces/ada-lab/icon'

const FILES_PATH = '/api/v1/workspaces/ada-lab/files'

async function renderSection(iconUrl: string | null = null) {
  const requests = stubXhr()

  const { fetchMock } = stubWorkspaceSettingsApi({
    workspace: { ...WORKSPACE, iconUrl },
  })

  await renderRoute('/workspaces/ada-lab/settings')

  const section = await screen.findByRole('region', { name: 'Іконка' })

  const change = within(section).getByRole('button', { name: 'Змінити іконку' })

  return { requests, fetchMock, section, change }
}

const findPicture = (section: HTMLElement) => {
  return within(section).queryByRole('img', { name: 'Ada Lab' })
}

const requestsTo = (
  fetchMock: ReturnType<typeof stubWorkspaceSettingsApi>['fetchMock'],
  path: string,
) => {
  return fetchMock.mock.calls
    .map(([request]) => request)
    .filter((request) => new URL(request.url).pathname === path)
}

describe('WorkspaceIconSection', () => {
  test('shows no picture and no removal without an icon', async () => {
    const { section } = await renderSection()

    expect(findPicture(section)).not.toBeInTheDocument()
    expect(
      within(section).queryByRole('button', { name: 'Прибрати іконку' }),
    ).not.toBeInTheDocument()
  })

  test('uploads a picture as the icon of this workspace and shows it', async () => {
    const { requests, fetchMock, section, change } = await renderSection()

    fireEvent.click(change)
    within(section).getByRole('button', {
      name: /^Виберіть картинку або перетягніть її сюди/,
    })
    chooseFile()
    await waitFor(() => expect(requests).toHaveLength(1))
    act(() => requests[0]?.respond(204))

    await waitFor(() => {
      expect(findPicture(section)?.querySelector('img')).toHaveAttribute(
        'src',
        ICON_URL,
      )
    })
    expect(findPicture(section)).toHaveAttribute('data-shape', 'square')
    expect(findPicture(section)).toHaveAttribute('data-size', 'lg')

    const [start] = requestsTo(fetchMock, FILES_PATH)

    await expect(start?.clone().json()).resolves.toMatchObject({
      purpose: 'workspace_icon',
    })
    await waitFor(() => expect(change).toHaveAttribute('aria-expanded', 'false'))
    expect(change).toHaveFocus()
  })

  test('removes the icon after a confirmation', async () => {
    const { fetchMock, section, change } = await renderSection(ICON_URL)

    fireEvent.click(within(section).getByRole('button', { name: 'Прибрати іконку' }))

    expect(requestsTo(fetchMock, ICON_PATH)).toHaveLength(0)

    const dialog = screen.getByRole('dialog', { name: 'Прибрати іконку?' })

    fireEvent.click(within(dialog).getByRole('button', { name: 'Прибрати' }))

    await waitFor(() => expect(findPicture(section)).not.toBeInTheDocument())
    expect(requestsTo(fetchMock, ICON_PATH)).toHaveLength(1)
    await waitFor(() => expect(change).toHaveFocus())
  })
})
