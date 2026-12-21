import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { afterEach, beforeEach, describe, expect, test } from 'vitest'
import type { Project, SavedProjectItem } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import {
  ARCHIVED_PROJECT,
  PROJECT,
  SECOND_PROJECT,
  stubProjectsApi,
} from '@features/projects/testing'
import {
  SAVED_PROJECT_ITEM,
  createSavedApi,
  stubSavedAlongside,
} from '@features/saved/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { SIDEBAR_PROJECTS_LIMIT } from '../../constants'
import { useSidebarStore } from '../../sidebar-store'

const HIDDEN = { hidden: true }

const FAVOURITES = { name: 'Обране', hidden: true }

const FOLD = { name: 'Згорнути проєкти', hidden: true }

function savedProject(project: Project, workspace = WORKSPACE): SavedProjectItem {
  return {
    ...SAVED_PROJECT_ITEM,
    id: crypto.randomUUID(),
    project: { id: project.id, key: project.key, name: project.name },
    workspace: { id: workspace.id, slug: workspace.slug, name: workspace.name },
  }
}

function makeProjects(count: number) {
  return Array.from({ length: count }, (_, index) => ({
    ...PROJECT,
    id: crypto.randomUUID(),
    key: `P${String.fromCharCode(65 + index)}`,
    name: `Project ${index}`,
  }))
}

async function renderSidebar(
  saved = createSavedApi(),
  projects: readonly Project[] = [PROJECT, SECOND_PROJECT],
) {
  const { fetchMock } = stubProjectsApi(undefined, projects, {
    isSaved: saved.isProjectSaved,
  })

  const savedFetchMock = stubSavedAlongside(fetchMock, saved)

  await renderRoute('/workspaces/ada-lab')

  await screen.findByRole('link', { name: /Проєкти/, ...HIDDEN })

  return savedFetchMock
}

function rowNames(list: HTMLElement) {
  return within(list)
    .getAllByRole('link', HIDDEN)
    .map((link) => link.textContent.replace(/\s+/g, ' ').trim())
}

describe('Sidebar favourite projects', () => {
  beforeEach(() => {
    stubMatchMedia(true)
  })

  afterEach(() => {
    localStorage.clear()
    useSidebarStore.setState({ isCollapsed: false, isProjectsCollapsed: false })
  })

  test('has no group while nothing is saved', async () => {
    await renderSidebar()

    await screen.findByRole('link', { name: /WEB\s*Website/, ...HIDDEN })

    expect(screen.queryByRole('list', FAVOURITES)).toBeNull()
  })

  test('puts a saved project in the group and not among the other rows', async () => {
    await renderSidebar(createSavedApi([savedProject(SECOND_PROJECT)]))

    const group = await screen.findByRole('list', FAVOURITES)

    expect(rowNames(group)).toEqual(['MOB Mobile app'])
    expect(
      screen.getAllByRole('link', { name: /MOB\s*Mobile app/, ...HIDDEN }),
    ).toHaveLength(1)
    expect(
      screen.getByRole('link', { name: /WEB\s*Website/, ...HIDDEN }),
    ).toBeInTheDocument()
  })

  test('orders the group by the saving, the earliest saved first', async () => {
    const saved = createSavedApi([
      savedProject(PROJECT),
      savedProject(SECOND_PROJECT),
    ])

    await renderSidebar(saved)

    await waitFor(() =>
      expect(rowNames(screen.getByRole('list', FAVOURITES))).toEqual([
        'MOB Mobile app',
        'WEB Website',
      ]),
    )
  })

  test('ignores a saved project of another workspace', async () => {
    const elsewhere = { ...WORKSPACE, id: crypto.randomUUID(), slug: 'other' }

    const other = {
      ...PROJECT,
      id: crypto.randomUUID(),
      key: 'OTH',
      name: 'Elsewhere',
    }

    await renderSidebar(createSavedApi([savedProject(other, elsewhere)]))

    await screen.findByRole('link', { name: /WEB\s*Website/, ...HIDDEN })

    expect(screen.queryByRole('list', FAVOURITES)).toBeNull()
  })

  test('does not show an archived favourite', async () => {
    const saved = createSavedApi([savedProject(ARCHIVED_PROJECT)])

    await renderSidebar(saved, [PROJECT, ARCHIVED_PROJECT])

    await screen.findByRole('link', { name: /WEB\s*Website/, ...HIDDEN })

    expect(screen.queryByRole('list', FAVOURITES)).toBeNull()
    expect(screen.queryByRole('link', { name: /OLD/, ...HIDDEN })).toBeNull()
  })

  test('stays when the projects are folded and is outside the first seven', async () => {
    const projects = makeProjects(10)

    const lastProject = projects[9]

    if (!lastProject) throw new Error('The ten projects are made')

    const saved = createSavedApi([savedProject(lastProject)])

    await renderSidebar(saved, projects)

    const group = await screen.findByRole('list', FAVOURITES)

    expect(
      screen.getAllByRole('link', { name: /Project \d/, ...HIDDEN }),
    ).toHaveLength(SIDEBAR_PROJECTS_LIMIT + 1)

    fireEvent.click(screen.getByRole('button', FOLD))

    expect(rowNames(group)).toEqual(['PJ Project 9'])
    expect(screen.queryByRole('link', { name: /Project 0/, ...HIDDEN })).toBeNull()
  })

  test('keeps the group in the list order when the saved list fails', async () => {
    const saved = createSavedApi([savedProject(PROJECT)])

    saved.failList(true)

    await renderSidebar(saved)

    const group = await screen.findByRole('list', FAVOURITES)

    expect(rowNames(group)).toEqual(['WEB Website'])
  })

  describe('star', () => {
    const SAVE = { name: 'Зберегти: Website', ...HIDDEN }

    const REMOVE = { name: 'Прибрати зі збереженого: Website', ...HIDDEN }

    test('is pressed in a favourite and not pressed in the other rows', async () => {
      await renderSidebar(createSavedApi([savedProject(PROJECT)]))

      expect(await screen.findByRole('button', REMOVE)).toHaveAttribute(
        'aria-pressed',
        'true',
      )
      expect(
        screen.getByRole('button', { name: 'Зберегти: Mobile app', ...HIDDEN }),
      ).toHaveAttribute('aria-pressed', 'false')
    })

    test('moves the project into the group at once and keeps it after the answer', async () => {
      const saved = createSavedApi()

      await renderSidebar(saved)

      fireEvent.click(await screen.findByRole('button', SAVE))

      const group = await screen.findByRole('list', FAVOURITES)

      expect(rowNames(group)).toEqual(['WEB Website'])

      await waitFor(() =>
        expect(saved.writes).toEqual([`PUT projects/${PROJECT.id}`]),
      )

      expect(rowNames(await screen.findByRole('list', FAVOURITES))).toEqual([
        'WEB Website',
      ])
    })

    test('returns the project to the other rows when unstarred', async () => {
      const saved = createSavedApi([savedProject(PROJECT)])

      await renderSidebar(saved)

      fireEvent.click(await screen.findByRole('button', REMOVE))

      await waitFor(() => expect(screen.queryByRole('list', FAVOURITES)).toBeNull())
      expect(
        screen.getByRole('link', { name: /WEB\s*Website/, ...HIDDEN }),
      ).toBeInTheDocument()

      await waitFor(() =>
        expect(saved.writes).toEqual([`DELETE projects/${PROJECT.id}`]),
      )
    })

    test('moves the project back and shows a toast when the server fails', async () => {
      const saved = createSavedApi()

      await renderSidebar(saved)

      saved.failWrites(true)

      fireEvent.click(await screen.findByRole('button', SAVE))

      expect(await screen.findByText('Не вдалося зберегти')).toBeVisible()
      await waitFor(() => expect(screen.queryByRole('list', FAVOURITES)).toBeNull())
    })
  })

  describe('collapsed', () => {
    beforeEach(() => {
      useSidebarStore.setState({ isCollapsed: true })
    })

    test('shows the favourites as named links and no other project', async () => {
      await renderSidebar(createSavedApi([savedProject(SECOND_PROJECT)]))

      const link = await screen.findByRole('link', {
        name: 'MOB Mobile app',
        ...HIDDEN,
      })

      expect(link).toHaveAttribute('href', '/workspaces/ada-lab/projects/MOB')
      expect(link).toHaveTextContent('MOB')
      expect(screen.queryByRole('link', { name: /WEB/, ...HIDDEN })).toBeNull()
      expect(
        screen.queryByRole('button', { name: /Зберегти/, ...HIDDEN }),
      ).toBeNull()
    })

    test('shows no project row when there is no favourite', async () => {
      await renderSidebar()

      expect(screen.queryByRole('link', { name: /WEB/, ...HIDDEN })).toBeNull()
    })
  })
})
