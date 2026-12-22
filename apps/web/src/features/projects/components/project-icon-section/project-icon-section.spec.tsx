import { act, fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { Project } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { chooseFile } from '@shared/testing/choose-file'
import { stubXhr } from '@shared/testing/stub-xhr'
import { ICON_URL } from '@features/workspaces/testing'
import { ARCHIVED_PROJECT, PROJECT, stubProjectsApi } from '../../testing'

async function renderSection(project: Project = PROJECT) {
  const requests = stubXhr()

  const { fetchMock } = stubProjectsApi(undefined, [project])

  await renderRoute(`/workspaces/ada-lab/projects/${project.key}/settings`)

  const section = await screen.findByRole('region', { name: 'Іконка' })

  return { requests, fetchMock, section }
}

const findPicture = (section: HTMLElement, name = 'Website') => {
  return within(section).queryByRole('img', { name })
}

describe('ProjectIconSection', () => {
  test('shows the key without an icon', async () => {
    const { section } = await renderSection()

    expect(within(section).getByText('WEB')).toBeVisible()
    expect(findPicture(section)).not.toBeInTheDocument()
  })

  test('sets the icon of the project and then removes it', async () => {
    const { requests, fetchMock, section } = await renderSection()

    const change = within(section).getByRole('button', {
      name: 'Змінити іконку',
    })

    fireEvent.click(change)
    chooseFile()
    await waitFor(() => expect(requests).toHaveLength(1))
    act(() => requests[0]?.respond(204))

    await waitFor(() => {
      expect(findPicture(section)?.querySelector('img')).toHaveAttribute(
        'src',
        ICON_URL,
      )
    })

    const start = fetchMock.mock.calls
      .map(([request]) => request)
      .find((request) => request.url.endsWith('/workspaces/ada-lab/files'))

    await expect(start?.clone().json()).resolves.toMatchObject({
      purpose: 'project_icon',
    })

    fireEvent.click(within(section).getByRole('button', { name: 'Прибрати іконку' }))
    fireEvent.click(
      within(screen.getByRole('dialog', { name: 'Прибрати іконку?' })).getByRole(
        'button',
        { name: 'Прибрати' },
      ),
    )

    await waitFor(() => expect(findPicture(section)).not.toBeInTheDocument())
    expect(within(section).getByText('WEB')).toBeVisible()
  })

  test('keeps the icon of an archived project and offers no change', async () => {
    const { section } = await renderSection({
      ...ARCHIVED_PROJECT,
      iconUrl: ICON_URL,
    })

    expect(findPicture(section, ARCHIVED_PROJECT.name)).toBeInTheDocument()
    expect(within(section).queryByRole('button')).not.toBeInTheDocument()
  })
})
