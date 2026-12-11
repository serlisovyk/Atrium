import { describe, expect, test } from 'vitest'
import { toTaskListRequest } from './to-task-list-request'

const NOW = new Date(2026, 11, 11, 23, 30)

describe('toTaskListRequest', () => {
  test('asks for the first page with the date of the browser', () => {
    expect(toTaskListRequest({}, NOW, true)).toEqual({
      page: 1,
      today: '2026-12-11',
    })
  })

  test('carries the filters, the search, the sort and the page', () => {
    const request = toTaskListRequest(
      {
        view: 'list',
        statusId: 'a,b',
        assignee: 'me',
        labelId: 'c',
        priority: 'high,urgent',
        deadline: 'overdue',
        sprint: 'none',
        search: 'footer',
        sort: 'dueDate',
        direction: 'desc',
        page: 3,
      },
      NOW,
      true,
    )

    expect(request).toEqual({
      statusId: 'a,b',
      assignee: 'me',
      labelId: 'c',
      priority: 'high,urgent',
      deadline: 'overdue',
      sprint: 'none',
      search: 'footer',
      sort: 'dueDate',
      direction: 'desc',
      page: 3,
      today: '2026-12-11',
    })
  })

  test('leaves the sprint out when the project has no sprints', () => {
    const request = toTaskListRequest({ sprint: 'none' }, NOW, false)

    expect(request.sprint).toBeUndefined()
  })

  test('leaves the view out of the request', () => {
    expect(toTaskListRequest({ view: 'list' }, NOW, true)).not.toHaveProperty('view')
  })
})
