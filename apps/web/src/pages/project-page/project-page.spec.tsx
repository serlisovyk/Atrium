import { screen } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { ARCHIVED_PROJECT, PROJECT } from '@features/projects/testing'
import { stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

function stubProjects() {
  return stubTasksApi(WORKSPACE, [PROJECT, ARCHIVED_PROJECT])
}

describe('ProjectPage', () => {
  beforeEach(() => stubMatchMedia(true))

  test('shows the name, the key, the description and the empty state', async () => {
    stubProjects()

    await renderRoute('/workspaces/ada-lab/projects/WEB')

    expect(await screen.findByRole('heading', { level: 1 })).toHaveTextContent(
      'Website',
    )
    expect(screen.getAllByRole('heading', { level: 1 })).toHaveLength(1)
    expect(screen.getByText('WEB', { selector: 'main span' })).toBeVisible()
    expect(screen.getByText('The public site and its blog')).toBeVisible()
    expect(
      await screen.findByRole('heading', { level: 2, name: 'Backlog' }),
    ).toBeVisible()
    expect(screen.getAllByText('Немає задач')).toHaveLength(4)
    expect(screen.queryByText('Архів')).toBeNull()
  })

  test('asks for the wide content column', async () => {
    stubProjects()

    await renderRoute('/workspaces/ada-lab/projects/WEB')

    const title = await screen.findByRole('heading', { level: 1 })

    expect(title.closest('[data-content-width]')).toHaveAttribute(
      'data-content-width',
      'wide',
    )
  })

  test('links back to the list of projects', async () => {
    stubProjects()

    await renderRoute('/workspaces/ada-lab/projects/WEB')

    expect(await screen.findByRole('link', { name: 'Усі проєкти' })).toHaveAttribute(
      'href',
      '/workspaces/ada-lab/projects',
    )
  })

  test('marks an archived project', async () => {
    stubProjects()

    await renderRoute('/workspaces/ada-lab/projects/OLD')

    expect(await screen.findByText('Архів')).toBeVisible()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('Old site')
  })

  test('shows the read-only strip only for an archived project', async () => {
    stubProjects()

    await renderRoute('/workspaces/ada-lab/projects/OLD')

    expect(await screen.findByText('Архів, тільки читання')).toBeVisible()
  })

  test('has no strip for an active project', async () => {
    stubProjects()

    await renderRoute('/workspaces/ada-lab/projects/WEB')

    await screen.findByRole('heading', { level: 1 })

    expect(screen.queryByText('Архів, тільки читання')).toBeNull()
  })

  test.each(['owner', 'admin'] as const)(
    'offers %s the settings of the project',
    async (role) => {
      stubTasksApi({ ...WORKSPACE, role }, [PROJECT])

      await renderRoute('/workspaces/ada-lab/projects/WEB')

      expect(
        await screen.findByRole('link', { name: 'Налаштування проєкту' }),
      ).toHaveAttribute('href', '/workspaces/ada-lab/projects/WEB/settings')
    },
  )

  test.each(['member', 'guest'] as const)('offers %s no settings', async (role) => {
    stubTasksApi({ ...WORKSPACE, role }, [PROJECT])

    await renderRoute('/workspaces/ada-lab/projects/WEB')

    await screen.findByRole('heading', { level: 1 })

    expect(screen.queryByRole('link', { name: 'Налаштування проєкту' })).toBeNull()
  })

  test('has no description line for a project without one', async () => {
    stubTasksApi(WORKSPACE, [{ ...PROJECT, description: '' }])

    await renderRoute('/workspaces/ada-lab/projects/WEB')

    await screen.findByRole('heading', { level: 1 })

    expect(screen.getByRole('main').querySelectorAll('p')).toHaveLength(0)
  })

  test.each([
    ['an unknown key', 'NOPE'],
    ['a malformed key', 'web'],
  ])('shows the not-found page for %s', async (_name, key) => {
    stubProjects()

    await renderRoute(`/workspaces/ada-lab/projects/${key}`)

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Сторінку не знайдено' }),
    ).toBeVisible()
  })
})
