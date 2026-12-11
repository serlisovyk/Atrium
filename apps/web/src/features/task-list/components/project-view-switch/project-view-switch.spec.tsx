import { fireEvent, screen } from '@testing-library/react'
import { beforeEach, describe, expect, test } from 'vitest'
import { renderRoute } from '@app/testing/render-route'
import { stubMatchMedia } from '@shared/testing/stub-match-media'
import { PROJECT } from '@features/projects/testing'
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

describe('ProjectViewSwitch', () => {
  beforeEach(() => stubMatchMedia(true))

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
