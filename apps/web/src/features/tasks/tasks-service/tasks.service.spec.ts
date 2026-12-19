import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import {
  BUG_TEMPLATE,
  FEED_ADA,
  FOOTER_TASK,
  OWN_COMMENT,
  OWN_TIME_ENTRY,
  STATUSES,
  createTimer,
} from '../testing'
import { tasksService } from './tasks.service'

const PROJECT_PATH = '/api/v1/workspaces/ada-lab/projects/WEB'

const LINK_ID = 'c0000000-0000-4000-8000-000000000001'

describe('tasksService', () => {
  test('list gets the tasks of a project', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({
        tasks: [
          { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
        ],
        total: 1,
      }),
    )

    await expect(tasksService.list('ada-lab', 'WEB')).resolves.toEqual({
      tasks: [
        { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
      ],
      total: 1,
    })
    expect(countRequests(fetchMock, `${PROJECT_PATH}/tasks`)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('restore posts to the restore of the task and returns the task', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({
        task: { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
      }),
    )

    await expect(tasksService.restore('ada-lab', 'WEB', 1)).resolves.toEqual({
      task: { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
    })
    expect(countRequests(fetchMock, `${PROJECT_PATH}/tasks/1/restore`)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('POST')
  })

  test('restore fails on a conflict', async () => {
    stubFetchHandler(() => errorResponse(409, 'PARENT_IN_TRASH'))

    await expect(tasksService.restore('ada-lab', 'WEB', 2)).rejects.toThrow()
  })

  test('listStatuses gets the statuses of a project', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ statuses: STATUSES }))

    await expect(tasksService.listStatuses('ada-lab', 'WEB')).resolves.toEqual({
      statuses: STATUSES,
    })
    expect(countRequests(fetchMock, `${PROJECT_PATH}/statuses`)).toBe(1)
  })

  test('listTemplates gets the task templates of a project', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ templates: [BUG_TEMPLATE] }),
    )

    await expect(tasksService.listTemplates('ada-lab', 'WEB')).resolves.toEqual({
      templates: [BUG_TEMPLATE],
    })
    expect(countRequests(fetchMock, `${PROJECT_PATH}/task-templates`)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('createFromTemplate posts the task to the template', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json(
        {
          task: {
            ...FOOTER_TASK,
            isSaved: false,
            isWatching: false,
            watcherCount: 0,
          },
        },
        { status: 201 },
      ),
    )

    await expect(
      tasksService.createFromTemplate('ada-lab', 'WEB', BUG_TEMPLATE.id, {
        title: 'Login fails',
      }),
    ).resolves.toEqual({
      task: { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
    })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    expect(
      countRequests(
        fetchMock,
        `${PROJECT_PATH}/task-templates/${BUG_TEMPLATE.id}/tasks`,
      ),
    ).toBe(1)
    await expect(request?.clone().json()).resolves.toEqual({ title: 'Login fails' })
  })

  test('update patches one task by its number', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({
        task: { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
      }),
    )

    await expect(
      tasksService.update('ada-lab', 'WEB', 1, { title: 'New' }),
    ).resolves.toEqual({
      task: { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
    })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('PATCH')
    expect(countRequests(fetchMock, `${PROJECT_PATH}/tasks/1`)).toBe(1)
    await expect(request?.clone().json()).resolves.toEqual({ title: 'New' })
  })

  test('feed gets a page of the feed, after a cursor when there is one', async () => {
    const page = { items: [OWN_COMMENT], nextCursor: null }

    const fetchMock = stubFetchHandler(() => Response.json(page))

    await expect(tasksService.feed('ada-lab', 'WEB', 1, undefined)).resolves.toEqual(
      page,
    )

    const cursor = `${OWN_COMMENT.createdAt}_${OWN_COMMENT.id}` as const

    await tasksService.feed('ada-lab', 'WEB', 1, cursor)

    const [first, second] = fetchMock.mock.calls.map(
      ([request]) => new URL(request.url),
    )

    expect(first?.pathname).toBe(`${PROJECT_PATH}/tasks/1/feed`)
    expect(first?.search).toBe('')
    expect(second?.searchParams.get('cursor')).toBe(cursor)
  })

  test('createComment posts the text to the comments of the task', async () => {
    const comment = {
      id: OWN_COMMENT.id,
      taskId: FOOTER_TASK.id,
      authorId: FEED_ADA.id,
      body: 'Done',
      createdAt: OWN_COMMENT.createdAt,
      editedAt: null,
    }

    const fetchMock = stubFetchHandler(() => Response.json({ comment }))

    await expect(
      tasksService.createComment('ada-lab', 'WEB', 1, { body: 'Done' }),
    ).resolves.toEqual({ comment })

    const [request] = fetchMock.mock.calls[0] ?? []

    expect(request?.method).toBe('POST')
    expect(countRequests(fetchMock, `${PROJECT_PATH}/tasks/1/comments`)).toBe(1)
    await expect(request?.clone().json()).resolves.toEqual({ body: 'Done' })
  })

  test('updateComment patches one comment and removeComment deletes it', async () => {
    const comment = {
      id: OWN_COMMENT.id,
      taskId: FOOTER_TASK.id,
      authorId: FEED_ADA.id,
      body: 'Fixed',
      createdAt: OWN_COMMENT.createdAt,
      editedAt: OWN_COMMENT.createdAt,
    }

    const fetchMock = stubFetchHandler((request) => {
      if (request.method === 'DELETE') return new Response(null, { status: 204 })

      return Response.json({ comment })
    })

    await tasksService.updateComment('ada-lab', 'WEB', 1, OWN_COMMENT.id, {
      body: 'Fixed',
    })
    await tasksService.removeComment('ada-lab', 'WEB', 1, OWN_COMMENT.id)

    const path = `${PROJECT_PATH}/tasks/1/comments/${OWN_COMMENT.id}`

    expect(fetchMock.mock.calls.map(([request]) => request.method)).toEqual([
      'PATCH',
      'DELETE',
    ])
    expect(countRequests(fetchMock, path)).toBe(2)
  })

  test('links gets the links of a task from its details', async () => {
    const links = {
      blocks: [],
      blockedBy: [
        {
          id: LINK_ID,
          key: 'WEB-3',
          title: 'Fix the menu',
          statusCategory: 'started',
        },
      ],
      relates: [],
      duplicates: [],
      duplicatedBy: [],
    }

    const fetchMock = stubFetchHandler(() =>
      Response.json({
        task: { ...FOOTER_TASK, isSaved: false, isWatching: false, watcherCount: 0 },
        links,
      }),
    )

    await expect(tasksService.links('ada-lab', 'WEB', 1)).resolves.toEqual({ links })
    expect(countRequests(fetchMock, `${PROJECT_PATH}/tasks/1`)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('createLink posts the type and the key, removeLink deletes one link', async () => {
    const links = {
      blocks: [],
      blockedBy: [],
      relates: [],
      duplicates: [],
      duplicatedBy: [],
    }

    const fetchMock = stubFetchHandler((request) => {
      if (request.method === 'DELETE') return new Response(null, { status: 204 })

      return Response.json({ links }, { status: 201 })
    })

    await expect(
      tasksService.createLink('ada-lab', 'WEB', 1, {
        type: 'blocks',
        taskKey: 'WEB-3',
      }),
    ).resolves.toEqual({ links })
    await tasksService.removeLink('ada-lab', 'WEB', 1, LINK_ID)

    const [post, remove] = fetchMock.mock.calls.map(([request]) => request)

    expect(post?.method).toBe('POST')
    expect(new URL(post?.url ?? '').pathname).toBe(`${PROJECT_PATH}/tasks/1/links`)
    await expect(post?.clone().json()).resolves.toEqual({
      type: 'blocks',
      taskKey: 'WEB-3',
    })
    expect(remove?.method).toBe('DELETE')
    expect(new URL(remove?.url ?? '').pathname).toBe(
      `${PROJECT_PATH}/tasks/1/links/${LINK_ID}`,
    )
  })

  test('timeEntries gets the entries of a task', async () => {
    const answer = { entries: [OWN_TIME_ENTRY], total: 1, page: 2, pageSize: 50 }
    const fetchMock = stubFetchHandler(() => Response.json(answer))

    await expect(tasksService.timeEntries('ada-lab', 'WEB', 1, 2)).resolves.toEqual(
      answer,
    )
    expect(countRequests(fetchMock, `${PROJECT_PATH}/tasks/1/time-entries`)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').search).toBe('?page=2')
  })

  test('createTimeEntry posts the day, the minutes and the note', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ entry: OWN_TIME_ENTRY }, { status: 201 }),
    )

    const request = { date: '2026-12-10', minutes: 90, note: 'Review' }

    await expect(
      tasksService.createTimeEntry('ada-lab', 'WEB', 1, request),
    ).resolves.toEqual({ entry: OWN_TIME_ENTRY })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(sent?.method).toBe('POST')
    expect(countRequests(fetchMock, `${PROJECT_PATH}/tasks/1/time-entries`)).toBe(1)
    await expect(sent?.clone().json()).resolves.toEqual(request)
  })

  test('updateTimeEntry patches one entry and removeTimeEntry deletes it', async () => {
    const fetchMock = stubFetchHandler((request) => {
      if (request.method === 'DELETE') return new Response(null, { status: 204 })

      return Response.json({ entry: OWN_TIME_ENTRY })
    })

    await tasksService.updateTimeEntry('ada-lab', 'WEB', 1, OWN_TIME_ENTRY.id, {
      minutes: 60,
    })
    await tasksService.removeTimeEntry('ada-lab', 'WEB', 1, OWN_TIME_ENTRY.id)

    const path = `${PROJECT_PATH}/tasks/1/time-entries/${OWN_TIME_ENTRY.id}`

    expect(fetchMock.mock.calls.map(([request]) => request.method)).toEqual([
      'PATCH',
      'DELETE',
    ])
    expect(countRequests(fetchMock, path)).toBe(2)
  })

  test('timer gets the timer of the caller, none when nothing runs', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ timer: null }))

    await expect(tasksService.timer()).resolves.toEqual({ timer: null })
    expect(countRequests(fetchMock, '/api/v1/timer')).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('GET')
  })

  test('startTimer posts the day to the timer of the task', async () => {
    const timer = createTimer(FOOTER_TASK)

    const fetchMock = stubFetchHandler(() => Response.json({ timer, entry: null }))

    await expect(
      tasksService.startTimer('ada-lab', 'WEB', 1, { date: '2026-12-12' }),
    ).resolves.toEqual({ timer, entry: null })
    expect(countRequests(fetchMock, `${PROJECT_PATH}/tasks/1/timer`)).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('POST')
    await expect(fetchMock.mock.calls[0]?.[0].json()).resolves.toEqual({
      date: '2026-12-12',
    })
  })

  test('stopTimer posts the stop and returns the entry that was saved', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ entry: OWN_TIME_ENTRY }),
    )

    await expect(tasksService.stopTimer()).resolves.toEqual({
      entry: OWN_TIME_ENTRY,
    })
    expect(countRequests(fetchMock, '/api/v1/timer/stop')).toBe(1)
    expect(fetchMock.mock.calls[0]?.[0].method).toBe('POST')
  })

  test('list encodes the key into one path segment', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ tasks: [], total: 0 }))

    await tasksService.list('ada-lab', '../me')

    expect(new URL(fetchMock.mock.calls[0]?.[0].url ?? '').pathname).toBe(
      '/api/v1/workspaces/ada-lab/projects/..%2Fme/tasks',
    )
  })

  test('list throws on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(404, 'NOT_FOUND'))

    await expect(tasksService.list('ada-lab', 'WEB')).rejects.toThrow()
  })

  test('list throws on a payload that fails its schema', async () => {
    stubFetchHandler(() => Response.json({ tasks: [{ id: 1 }] }))

    await expect(tasksService.list('ada-lab', 'WEB')).rejects.toThrow()
  })
})
