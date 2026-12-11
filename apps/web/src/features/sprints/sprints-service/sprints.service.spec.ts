import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { FIRST_SPRINT } from '../testing'
import { sprintsService } from './sprints.service'

const SPRINTS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/sprints'

describe('sprintsService', () => {
  test('list gets the sprints of the project', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ sprints: [FIRST_SPRINT] }),
    )

    await expect(sprintsService.list('ada-lab', 'WEB')).resolves.toEqual({
      sprints: [FIRST_SPRINT],
    })

    expect(countRequests(fetchMock, SPRINTS_PATH)).toBe(1)
  })

  test('list rejects a payload that is not a list of sprints', async () => {
    stubFetchHandler(() => Response.json({ sprints: [{ id: 1 }] }))

    await expect(sprintsService.list('ada-lab', 'WEB')).rejects.toThrow()
  })

  test('create posts the sprint and returns it', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ sprint: FIRST_SPRINT }, { status: 201 }),
    )

    const request = { name: 'Sprint 1', goal: '', startDate: null, endDate: null }

    await expect(sprintsService.create('ada-lab', 'WEB', request)).resolves.toEqual({
      sprint: FIRST_SPRINT,
    })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(countRequests(fetchMock, SPRINTS_PATH)).toBe(1)
    expect(sent?.method).toBe('POST')
    await expect(sent?.json()).resolves.toEqual(request)
  })

  test('update patches one sprint by its id', async () => {
    const fetchMock = stubFetchHandler(() => Response.json({ sprint: FIRST_SPRINT }))

    await sprintsService.update('ada-lab', 'WEB', FIRST_SPRINT.id, { goal: 'Ship' })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(countRequests(fetchMock, `${SPRINTS_PATH}/${FIRST_SPRINT.id}`)).toBe(1)
    expect(sent?.method).toBe('PATCH')
    await expect(sent?.json()).resolves.toEqual({ goal: 'Ship' })
  })

  test('remove deletes one sprint by its id', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await sprintsService.remove('ada-lab', 'WEB', FIRST_SPRINT.id)

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(countRequests(fetchMock, `${SPRINTS_PATH}/${FIRST_SPRINT.id}`)).toBe(1)
    expect(sent?.method).toBe('DELETE')
  })
})
