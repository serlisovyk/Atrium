import { screen } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import type { Project, SavedProjectItem } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT, SECOND_PROJECT, stubProjectsApi } from '@features/projects/testing'
import {
  SAVED_PROJECT_ITEM,
  createSavedApi,
  stubSavedAlongside,
} from '@features/saved/testing'
import { ICON_URL, WORKSPACE } from '@features/workspaces/testing'
import { useSidebarStore } from '../../sidebar-store'

const PICTURED: Project = { ...PROJECT, iconUrl: ICON_URL }

const SAVED: SavedProjectItem = {
  ...SAVED_PROJECT_ITEM,
  project: { id: PICTURED.id, key: PICTURED.key, name: PICTURED.name },
  workspace: {
    id: WORKSPACE.id,
    slug: WORKSPACE.slug,
    name: WORKSPACE.name,
  },
}

async function renderSidebar(saved = createSavedApi()) {
  const { fetchMock } = stubProjectsApi(undefined, [PICTURED, SECOND_PROJECT], {
    isSaved: saved.isProjectSaved,
  })

  stubSavedAlongside(fetchMock, saved)

  await renderRoute('/workspaces/ada-lab')
}

function findPicture(link: HTMLElement) {
  return link.querySelector('[role="img"] img')
}

describe('Sidebar project icons', () => {
  beforeEach(() => {
    stubMatchMedia(true)
  })

  afterEach(() => {
    localStorage.clear()
    useSidebarStore.setState({ isCollapsed: false, isProjectsCollapsed: false })
  })

  test('shows the icon beside the key and keeps the name of the link', async () => {
    await renderSidebar()

    const link = await screen.findByRole('link', {
      name: 'WEB Website',
      hidden: true,
    })

    expect(findPicture(link)).toHaveAttribute('src', ICON_URL)
    expect(link).toHaveTextContent('WEB')

    const plain = screen.getByRole('link', {
      name: 'MOB Mobile app',
      hidden: true,
    })

    expect(plain.querySelector('[role="img"]')).toBeNull()
  })

  test('shows the icon of a favourite instead of its key when collapsed', async () => {
    useSidebarStore.setState({ isCollapsed: true })

    await renderSidebar(createSavedApi([SAVED]))

    const link = await screen.findByRole('link', {
      name: 'WEB Website',
      hidden: true,
    })

    expect(findPicture(link)).toHaveAttribute('src', ICON_URL)
    expect(link).not.toHaveTextContent('WEB')
    expect(
      screen
        .getAllByRole('tooltip', { hidden: true })
        .map(({ textContent }) => textContent),
    ).toContain('WEB Website')
  })
})
