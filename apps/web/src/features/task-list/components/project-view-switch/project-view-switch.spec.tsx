import { cleanup, fireEvent, screen, waitFor } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
import { stubSprintsApi } from '@features/sprints/testing'
import { FOOTER_TASK, TASKS, stubTasksApi } from '@features/tasks/testing'
import { WORKSPACE } from '@features/workspaces/testing'

const PROJECT_URL = '/workspaces/ada-lab/projects/WEB'

const BOARD = { name: 'Дошка задач' }

const LIST = { name: 'Список задач' }

async function renderProject(url = PROJECT_URL) {
  stubTasksApi(WORKSPACE, [PROJECT], { tasks: TASKS })

  const rendered = await renderRoute(url)

  await screen.findByRole('radiogroup', { name: 'Вигляд проєкту' })

  return rendered
}

async function renderSprintProject(url = PROJECT_URL) {
  stubSprintsApi(WORKSPACE, [{ ...PROJECT, sprintsEnabled: true }], { tasks: TASKS })

  const rendered = await renderRoute(url)

  await screen.findByRole('radiogroup', { name: 'Вигляд проєкту' })

  return rendered
}

describe('ProjectViewSwitch', () => {
  beforeEach(() => stubMatchMedia(true))

  describe('the backlog view, which exists only when the project has sprints', () => {
    test('is an option of the switch when sprints are on in the project', async () => {
      await renderSprintProject()

      expect(screen.getAllByRole('radio')).toHaveLength(4)
      expect(screen.getByRole('radio', { name: 'Беклог' })).not.toBeChecked()
    })

    test('is no option of the switch when sprints are off in the project', async () => {
      await renderProject()

      expect(screen.queryByRole('radio', { name: 'Беклог' })).toBeNull()
    })

    test('is chosen by ?view=backlog and shows the backlog when sprints are on', async () => {
      await renderSprintProject(`${PROJECT_URL}?view=backlog`)

      expect(screen.getByRole('radio', { name: 'Беклог' })).toBeChecked()
      expect(
        await screen.findByRole('region', { name: 'Беклог проєкту' }),
      ).toBeVisible()
      expect(screen.queryByRole('region', BOARD)).toBeNull()
    })

    test('shows the board for ?view=backlog when sprints are off', async () => {
      await renderProject(`${PROJECT_URL}?view=backlog`)

      expect(screen.getByRole('radio', { name: 'Дошка' })).toBeChecked()
      expect(await screen.findByRole('region', BOARD)).toBeVisible()
    })

    test('goes into the address and out of it again', async () => {
      const { router } = await renderSprintProject()

      fireEvent.click(screen.getByRole('radio', { name: 'Беклог' }))

      expect(
        await screen.findByRole('region', { name: 'Беклог проєкту' }),
      ).toBeVisible()
      expect(router.state.location.search).toEqual({ view: 'backlog' })

      fireEvent.click(screen.getByRole('radio', { name: 'Дошка' }))

      expect(await screen.findByRole('region', BOARD)).toBeVisible()
      expect(router.state.location.search).toEqual({})
    })
  })

  describe('the time', () => {
    test('is an option with and without sprints', async () => {
      await renderProject()

      expect(screen.getAllByRole('radio')).toHaveLength(3)
      expect(screen.getByRole('radio', { name: 'Час' })).not.toBeChecked()

      cleanup()

      await renderSprintProject()

      expect(screen.getByRole('radio', { name: 'Час' })).not.toBeChecked()
    })

    test('is chosen by the address', async () => {
      await renderProject(`${PROJECT_URL}?view=time`)

      expect(screen.getByRole('radio', { name: 'Час' })).toBeChecked()
      expect(screen.queryByRole('region', BOARD)).toBeNull()
    })

    test('goes into the address, and leaving it drops its params', async () => {
      const { router } = await renderProject(`${PROJECT_URL}?priority=high`)

      fireEvent.click(screen.getByRole('radio', { name: 'Час' }))

      await waitFor(() => {
        expect(router.state.location.search).toEqual({
          view: 'time',
          priority: 'high',
        })
      })

      router.history.push(`${PROJECT_URL}?view=time&from=2026-12-01&to=2026-12-31`)

      await waitFor(() => {
        expect(router.state.location.search).toEqual({
          view: 'time',
          from: '2026-12-01',
          to: '2026-12-31',
        })
      })

      fireEvent.click(screen.getByRole('radio', { name: 'Дошка' }))

      expect(await screen.findByRole('region', BOARD)).toBeVisible()
      expect(router.state.location.search).toEqual({})
    })
  })

  test('chooses the board when the address has no view', async () => {
    await renderProject()

    expect(screen.getByRole('radio', { name: 'Дошка' })).toBeChecked()
    expect(screen.getByRole('radio', { name: 'Список' })).not.toBeChecked()
    expect(await screen.findByRole('region', BOARD)).toBeVisible()
    expect(screen.queryByRole('region', LIST)).toBeNull()
  })

  test('shows the list when the address says so', async () => {
    await renderProject(`${PROJECT_URL}?view=list`)

    expect(screen.getByRole('radio', { name: 'Список' })).toBeChecked()
    expect(await screen.findByRole('region', LIST)).toBeVisible()
    expect(screen.queryByRole('region', BOARD)).toBeNull()
  })

  test('takes an unknown view for the board', async () => {
    await renderProject(`${PROJECT_URL}?view=table`)

    expect(screen.getByRole('radio', { name: 'Дошка' })).toBeChecked()
    expect(await screen.findByRole('region', BOARD)).toBeVisible()
  })

  test('puts the view into the address and takes it out again', async () => {
    const { router } = await renderProject()

    fireEvent.click(screen.getByRole('radio', { name: 'Список' }))

    expect(await screen.findByRole('region', LIST)).toBeVisible()
    expect(router.state.location.search).toEqual({ view: 'list' })

    fireEvent.click(screen.getByRole('radio', { name: 'Дошка' }))

    expect(await screen.findByRole('region', BOARD)).toBeVisible()
    expect(router.state.location.search).toEqual({})
  })

  test('keeps the other params of the address when the view changes', async () => {
    const { router } = await renderProject(`${PROJECT_URL}?priority=high`)

    fireEvent.click(screen.getByRole('radio', { name: 'Список' }))

    await screen.findByRole('region', LIST)

    expect(router.state.location.search).toEqual({
      view: 'list',
      priority: 'high',
    })
  })

  test('shows the page for a malformed address and drops what is wrong', async () => {
    const { router } = await renderProject(
      `${PROJECT_URL}?view=list&priority=bogus&page=-4&statusId=x`,
    )

    expect(await screen.findByRole('region', LIST)).toBeVisible()
    expect(screen.getByRole('heading', { level: 1, name: 'Website' })).toBeVisible()
    expect(router.state.location.search).toEqual({ view: 'list' })
  })

  test('keeps the params when a task is opened and closed', async () => {
    const { router } = await renderProject(`${PROJECT_URL}?priority=high`)

    fireEvent.click(
      await screen.findByRole('link', { name: new RegExp(FOOTER_TASK.title) }),
    )

    expect(await screen.findByRole('dialog', { name: 'WEB-1' })).toBeVisible()
    expect(router.state.location.search).toEqual({ priority: 'high' })

    fireEvent.click(screen.getByRole('button', { name: 'Закрити' }))

    await screen.findByRole('region', BOARD)

    expect(router.state.location.pathname).toBe(PROJECT_URL)
    expect(router.state.location.search).toEqual({ priority: 'high' })
  })

  test('keeps the params when a task opened by a link is closed', async () => {
    const { router } = await renderProject(
      `${PROJECT_URL}/tasks/1?view=list&priority=high`,
    )

    fireEvent.click(await screen.findByRole('button', { name: 'Закрити' }))

    await screen.findByRole('region', LIST)

    expect(router.state.location.pathname).toBe(PROJECT_URL)
    expect(router.state.location.search).toEqual({
      view: 'list',
      priority: 'high',
    })
  })
})
