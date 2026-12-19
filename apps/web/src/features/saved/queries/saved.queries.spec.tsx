import type { QueryClient } from '@tanstack/react-query'
import { act, waitFor } from '@testing-library/react'
import { describe, expect, test } from 'vitest'
import type { InfiniteData } from '@tanstack/react-query'
import type {
  ProjectResponse,
  ProjectsResponse,
  SavedItem,
  SavedResponse,
  TasksResponse,
} from '@atrium/shared'
import { API_QUERY_KEYS } from '@shared/config'
import type { SavedProjects } from '../types'
import { PROJECT } from '@features/projects/testing'
import { FOOTER_TASK } from '@features/tasks/testing'
import { renderHookWithQuery } from '@shared/testing/render-hook-with-query'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import {
  SAVED_PROJECT_ITEM,
  SAVED_TASK_ITEM,
  createSavedApi,
  stubSavedApi,
} from '../testing'
import {
  useSaveProjectMutation,
  useSaveTaskMutation,
  useSavedProjectsQuery,
  useSavedQuery,
} from './saved.queries'

const TASKS_KEY = API_QUERY_KEYS.projectTasks('ada-lab', 'WEB')
const PROJECT_KEY = API_QUERY_KEYS.project('ada-lab', 'WEB')
const PROJECTS_KEY = API_QUERY_KEYS.projects('ada-lab')

const TASKS: TasksResponse = {
  tasks: [{ ...FOOTER_TASK, isSaved: true, isWatching: false, watcherCount: 0 }],
  total: 1,
}

const PROJECT_RESPONSE: ProjectResponse = {
  project: { ...PROJECT, isSaved: true },
}

const PROJECTS: ProjectsResponse = {
  projects: [{ ...PROJECT, isSaved: true, taskCount: 0 }],
}

const SAVED_ITEMS = [SAVED_TASK_ITEM, SAVED_PROJECT_ITEM]

const SAVED_PAGES: InfiniteData<SavedResponse> = {
  pages: [{ items: SAVED_ITEMS, total: 2, page: 1, pageSize: 50 }],
  pageParams: [1],
}

const SAVED_PROJECTS = { items: [SAVED_PROJECT_ITEM] }

function seedSaved(view: { queryClient: QueryClient }) {
  view.queryClient.setQueryData(API_QUERY_KEYS.SAVED_LIST, SAVED_PAGES)
  view.queryClient.setQueryData(API_QUERY_KEYS.SAVED_PROJECTS, SAVED_PROJECTS)
}

function manyProjects(count: number): SavedItem[] {
  return Array.from({ length: count }, (_value, index) => ({
    ...SAVED_PROJECT_ITEM,
    id: `0195d6c0-0000-7000-8000-${String(index).padStart(12, '0')}`,
    project: {
      ...SAVED_PROJECT_ITEM.project,
      id: `0195d6c0-0000-7000-8001-${String(index).padStart(12, '0')}`,
    },
  }))
}

function holdWrites(gate: Promise<undefined>) {
  const api = createSavedApi([SAVED_TASK_ITEM, SAVED_PROJECT_ITEM])

  stubFetchHandler(async (request) => {
    if (request.method !== 'GET') await gate

    return api.answer(request) ?? new Response(null, { status: 404 })
  })
}

function renderSaveTask() {
  const view = renderHookWithQuery(() => useSaveTaskMutation('ada-lab', 'WEB'))

  view.queryClient.setQueryData(TASKS_KEY, TASKS)
  seedSaved(view)

  return view
}

function renderSaveProject() {
  const view = renderHookWithQuery(() => useSaveProjectMutation('ada-lab', 'WEB'))

  view.queryClient.setQueryData(PROJECT_KEY, PROJECT_RESPONSE)
  view.queryClient.setQueryData(PROJECTS_KEY, PROJECTS)
  seedSaved(view)

  return view
}

describe('useSavedQuery', () => {
  test('returns the saved items once they are read', async () => {
    stubSavedApi(SAVED_ITEMS)

    const { result } = renderHookWithQuery(() => useSavedQuery())

    expect(result.current.isPending).toBe(true)

    await waitFor(() => expect(result.current.items).toEqual(SAVED_ITEMS))

    expect(result.current.hasMore).toBe(false)
  })

  test('loads the next page on demand and keeps the first one', async () => {
    stubSavedApi(manyProjects(51))

    const { result } = renderHookWithQuery(() => useSavedQuery())

    await waitFor(() => expect(result.current.items).toHaveLength(50))

    expect(result.current.hasMore).toBe(true)

    act(() => {
      result.current.loadMore()
    })

    await waitFor(() => expect(result.current.items).toHaveLength(51))

    expect(result.current.hasMore).toBe(false)
  })

  test('reports an error when the list cannot be read', async () => {
    const { failList } = stubSavedApi()

    failList(true)

    const { result } = renderHookWithQuery(() => useSavedQuery())

    await waitFor(() => expect(result.current.isError).toBe(true))
  })
})

describe('useSavedProjectsQuery', () => {
  test('walks every page of the saved projects', async () => {
    const { fetchMock } = stubSavedApi([SAVED_TASK_ITEM, ...manyProjects(250)])

    const { result } = renderHookWithQuery(() => useSavedProjectsQuery())

    await waitFor(() => expect(result.current.items).toHaveLength(250))

    const searches = fetchMock.mock.calls.map(
      ([request]) => new URL(request.url).search,
    )

    expect(searches).toEqual([
      '?kind=project&page=1&pageSize=100',
      '?kind=project&page=2&pageSize=100',
      '?kind=project&page=3&pageSize=100',
    ])
  })
})

describe('useSaveTaskMutation', () => {
  test('clears the flag and the saved row before the server answers', async () => {
    const { promise: gate, resolve } = Promise.withResolvers<undefined>()

    holdWrites(gate)

    const { result, queryClient } = renderSaveTask()

    act(() => {
      result.current.setTaskSaved({ id: FOOTER_TASK.id, isSaved: false })
    })

    await waitFor(() => {
      expect(
        queryClient.getQueryData<TasksResponse>(TASKS_KEY)?.tasks[0]?.isSaved,
      ).toBe(false)
    })

    expect(
      queryClient
        .getQueryData<InfiniteData<SavedResponse>>(API_QUERY_KEYS.SAVED_LIST)
        ?.pages.flatMap((page) => page.items),
    ).toEqual([SAVED_PROJECT_ITEM])

    resolve(undefined)
  })

  test('restores both caches and reports isError when the server refuses', async () => {
    const { failWrites } = stubSavedApi([SAVED_TASK_ITEM, SAVED_PROJECT_ITEM])

    failWrites(true)

    const { result, queryClient } = renderSaveTask()

    expect(result.current.isError).toBe(false)

    act(() => {
      result.current.setTaskSaved({ id: FOOTER_TASK.id, isSaved: false })
    })

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(queryClient.getQueryData(TASKS_KEY)).toEqual(TASKS)
    expect(queryClient.getQueryData(API_QUERY_KEYS.SAVED_LIST)).toEqual(SAVED_PAGES)
    expect(queryClient.getQueryData(API_QUERY_KEYS.SAVED_PROJECTS)).toEqual(
      SAVED_PROJECTS,
    )
  })
})

describe('useSaveProjectMutation', () => {
  test('clears the flag in the project, the list and the saved row at once', async () => {
    const { promise: gate, resolve } = Promise.withResolvers<undefined>()

    holdWrites(gate)

    const { result, queryClient } = renderSaveProject()

    act(() => {
      result.current.setProjectSaved({ id: PROJECT.id, isSaved: false })
    })

    await waitFor(() => {
      expect(
        queryClient.getQueryData<ProjectResponse>(PROJECT_KEY)?.project.isSaved,
      ).toBe(false)
    })

    expect(
      queryClient.getQueryData<ProjectsResponse>(PROJECTS_KEY)?.projects[0]?.isSaved,
    ).toBe(false)
    expect(
      queryClient
        .getQueryData<InfiniteData<SavedResponse>>(API_QUERY_KEYS.SAVED_LIST)
        ?.pages.flatMap((page) => page.items),
    ).toEqual([SAVED_TASK_ITEM])
    expect(
      queryClient.getQueryData<SavedProjects>(API_QUERY_KEYS.SAVED_PROJECTS)?.items,
    ).toEqual([])

    resolve(undefined)
  })

  test('restores the three caches and reports isError when the server refuses', async () => {
    const { failWrites } = stubSavedApi([SAVED_TASK_ITEM, SAVED_PROJECT_ITEM])

    failWrites(true)

    const { result, queryClient } = renderSaveProject()

    expect(result.current.isError).toBe(false)

    act(() => {
      result.current.setProjectSaved({ id: PROJECT.id, isSaved: false })
    })

    await waitFor(() => expect(result.current.isError).toBe(true))

    expect(queryClient.getQueryData(PROJECT_KEY)).toEqual(PROJECT_RESPONSE)
    expect(queryClient.getQueryData(PROJECTS_KEY)).toEqual(PROJECTS)
    expect(queryClient.getQueryData(API_QUERY_KEYS.SAVED_LIST)).toEqual(SAVED_PAGES)
    expect(queryClient.getQueryData(API_QUERY_KEYS.SAVED_PROJECTS)).toEqual(
      SAVED_PROJECTS,
    )
  })
})
