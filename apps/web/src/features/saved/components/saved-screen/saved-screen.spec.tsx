import { fireEvent, screen, waitFor, within } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { SavedItem } from '@atrium/shared'
import { renderRoute } from '@app/testing/render-route'
import { errorResponse } from '@shared/testing/error-response'
import { holdRequests } from '@shared/testing/hold-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { WORKSPACE, answerWorkspaces } from '@features/workspaces/testing'
import { SAVED_PROJECT_ITEM, SAVED_TASK_ITEM, createSavedApi } from '../../testing'

const PATH = '/saved'

const REMOVE_TASK = { name: 'Прибрати зі збереженого: Draw the footer' }

const REMOVE_PROJECT = { name: 'Прибрати зі збереженого: Website' }

function stubScreenApi(items: readonly SavedItem[]) {
  const saved = createSavedApi(items)

  const fetchMock = stubFetchHandler((request) => {
    return (
      saved.answer(request) ??
      answerWorkspaces(request, [WORKSPACE]) ??
      errorResponse(404, 'NOT_FOUND')
    )
  })

  return { ...saved, fetchMock }
}

async function renderScreen(items: readonly SavedItem[]) {
  const api = stubScreenApi(items)

  await renderRoute(PATH)

  return api
}

function getGroup(name: string) {
  return within(screen.getByRole('region', { name }))
}

describe('SavedScreen', () => {
  test('loads the next page with the show-more button and hides it on the last one', async () => {
    const items = Array.from({ length: 51 }, (_value, index) => ({
      ...SAVED_TASK_ITEM,
      id: `0195d6c0-0000-7000-8000-${String(index).padStart(12, '0')}`,
      task: { ...SAVED_TASK_ITEM.task, title: `Task ${index}` },
    }))

    await renderScreen(items)

    const tasks = await screen.findByRole('region', { name: 'Задачі' })

    expect(within(tasks).getAllByRole('listitem')).toHaveLength(50)

    fireEvent.click(screen.getByRole('button', { name: 'Показати ще' }))

    await waitFor(() => {
      expect(within(tasks).getAllByRole('listitem')).toHaveLength(51)
    })

    expect(screen.queryByRole('button', { name: 'Показати ще' })).toBeNull()
  })

  test('has no show-more button when everything fits on one page', async () => {
    await renderScreen([SAVED_TASK_ITEM])

    await screen.findByRole('region', { name: 'Задачі' })

    expect(screen.queryByRole('button', { name: 'Показати ще' })).toBeNull()
  })

  test('shows the saved tasks and projects in two groups', async () => {
    await renderScreen([SAVED_TASK_ITEM, SAVED_PROJECT_ITEM])

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Збережене' }),
    ).toBeVisible()

    await screen.findByRole('region', { name: 'Задачі' })

    const tasks = getGroup('Задачі')
    const projects = getGroup('Проєкти')

    expect(tasks.getAllByRole('listitem')).toHaveLength(1)
    expect(projects.getAllByRole('listitem')).toHaveLength(1)
  })

  test('shows a task with its key, title, project and workspace, linked to its dialog', async () => {
    await renderScreen([SAVED_TASK_ITEM])

    const link = await screen.findByRole('link', { name: 'WEB-1 Draw the footer' })

    const row = link.closest('li')

    if (!row) throw new Error('No row')

    expect(link).toHaveAttribute('href', '/workspaces/ada-lab/projects/WEB/tasks/1')
    expect(within(row).getByText('Website · Ada Lab')).toBeVisible()
  })

  test('shows a project with its key, name and workspace, linked to its page', async () => {
    await renderScreen([SAVED_PROJECT_ITEM])

    const link = await screen.findByRole('link', { name: 'WEB Website' })

    const row = link.closest('li')

    if (!row) throw new Error('No row')

    expect(link).toHaveAttribute('href', '/workspaces/ada-lab/projects/WEB')
    expect(within(row).getByText('Ada Lab')).toBeVisible()
  })

  test('has no group for a kind with no rows', async () => {
    await renderScreen([SAVED_PROJECT_ITEM])

    await screen.findByRole('region', { name: 'Проєкти' })

    expect(screen.queryByRole('region', { name: 'Задачі' })).toBeNull()
  })

  test('removes a row at once and asks the server to forget it', async () => {
    const { writes } = await renderScreen([SAVED_TASK_ITEM, SAVED_PROJECT_ITEM])

    fireEvent.click(await screen.findByRole('button', REMOVE_TASK))

    await waitFor(() => expect(screen.queryByRole('button', REMOVE_TASK)).toBeNull())
    expect(screen.queryByRole('region', { name: 'Задачі' })).toBeNull()
    expect(screen.getByRole('button', REMOVE_PROJECT)).toBeVisible()
    await waitFor(() =>
      expect(writes).toEqual([`DELETE tasks/${SAVED_TASK_ITEM.task.id}`]),
    )
  })

  test('removes a project row', async () => {
    const { writes } = await renderScreen([SAVED_PROJECT_ITEM])

    fireEvent.click(await screen.findByRole('button', REMOVE_PROJECT))

    expect(await screen.findByText('Поки нічого не збережено')).toBeVisible()
    expect(writes).toEqual([`DELETE projects/${SAVED_PROJECT_ITEM.project.id}`])
  })

  test('brings the row back with a toast when the server fails', async () => {
    const { failWrites } = await renderScreen([SAVED_TASK_ITEM])

    const remove = await screen.findByRole('button', REMOVE_TASK)

    failWrites(true)
    fireEvent.click(remove)

    expect(
      await screen.findByText('Не вдалося прибрати зі збереженого'),
    ).toBeVisible()
    expect(await screen.findByRole('button', REMOVE_TASK)).toBeVisible()
  })

  test('shows the hint about the star when nothing is saved', async () => {
    await renderScreen([])

    expect(await screen.findByText('Поки нічого не збережено')).toBeVisible()
    expect(
      screen.getByText("Позначте задачу або проєкт зірочкою, і вони з'являться тут"),
    ).toBeVisible()
    expect(screen.queryByRole('region')).toBeNull()
  })

  test('shows a skeleton while loading', async () => {
    const { fetchMock } = stubScreenApi([SAVED_TASK_ITEM])

    holdRequests(fetchMock, '/api/v1/saved')

    await renderRoute(PATH)

    expect(
      await screen.findByRole('status', { name: 'Завантаження збереженого' }),
    ).toBeVisible()
  })

  test('shows a load error with a retry that loads the list', async () => {
    const { failList } = stubScreenApi([SAVED_TASK_ITEM])

    failList(true)

    await renderRoute(PATH)

    expect(await screen.findByText('Не вдалося завантажити збережене')).toBeVisible()

    failList(false)
    fireEvent.click(screen.getByRole('button', { name: 'Спробувати ще раз' }))

    expect(await screen.findByRole('button', REMOVE_TASK)).toBeVisible()
  })
})
