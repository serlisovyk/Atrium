import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ACTIVE_SPRINT, COMPLETED_SPRINT, FIRST_SPRINT } from '../testing'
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

  test('start posts to the start of one sprint and returns it', async () => {
    const started = { ...FIRST_SPRINT, state: 'active', startPoints: 5 }

    const fetchMock = stubFetchHandler(() => Response.json({ sprint: started }))

    await expect(
      sprintsService.start('ada-lab', 'WEB', FIRST_SPRINT.id),
    ).resolves.toEqual({ sprint: started })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(
      countRequests(fetchMock, `${SPRINTS_PATH}/${FIRST_SPRINT.id}/start`),
    ).toBe(1)
    expect(sent?.method).toBe('POST')
  })

  test('start fails on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(409, 'SPRINT_ALREADY_ACTIVE'))

    await expect(
      sprintsService.start('ada-lab', 'WEB', FIRST_SPRINT.id),
    ).rejects.toThrow()
  })

  test('complete posts where the open tasks go and returns the sprint', async () => {
    const completed = { ...FIRST_SPRINT, state: 'completed', completedPoints: 3 }

    const fetchMock = stubFetchHandler(() => Response.json({ sprint: completed }))

    await expect(
      sprintsService.complete('ada-lab', 'WEB', FIRST_SPRINT.id, { moveTo: null }),
    ).resolves.toEqual({ sprint: completed })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(
      countRequests(fetchMock, `${SPRINTS_PATH}/${FIRST_SPRINT.id}/complete`),
    ).toBe(1)
    expect(sent?.method).toBe('POST')
    await expect(sent?.json()).resolves.toEqual({ moveTo: null })
  })

  test('complete fails on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(409, 'SPRINT_STATE'))

    await expect(
      sprintsService.complete('ada-lab', 'WEB', FIRST_SPRINT.id, { moveTo: null }),
    ).rejects.toThrow()
  })

  test('velocity gets the completed sprints of the project', async () => {
    const velocity = {
      sprints: [
        {
          id: COMPLETED_SPRINT.id,
          number: 4,
          name: 'Sprint 4',
          startPoints: 3,
          completedPoints: 3,
        },
      ],
    }

    const fetchMock = stubFetchHandler(() => Response.json(velocity))

    await expect(sprintsService.velocity('ada-lab', 'WEB')).resolves.toEqual(
      velocity,
    )

    expect(countRequests(fetchMock, `${SPRINTS_PATH}/velocity`)).toBe(1)
  })

  test('velocity rejects a payload that is not a velocity', async () => {
    stubFetchHandler(() => Response.json({ sprints: [{ id: 1 }] }))

    await expect(sprintsService.velocity('ada-lab', 'WEB')).rejects.toThrow()
  })

  test('burndown gets one sprint with the time zone', async () => {
    const burndown = {
      burndown: {
        sprintId: ACTIVE_SPRINT.id,
        startPoints: 5,
        days: [{ date: '2026-12-01', scope: 5, remaining: 5, ideal: 2.5 }],
      },
    }

    const fetchMock = stubFetchHandler(() => Response.json(burndown))

    await expect(
      sprintsService.burndown('ada-lab', 'WEB', ACTIVE_SPRINT.id, 'Europe/Kyiv'),
    ).resolves.toEqual(burndown)

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(
      countRequests(fetchMock, `${SPRINTS_PATH}/${ACTIVE_SPRINT.id}/burndown`),
    ).toBe(1)
    expect(new URL(sent?.url ?? '').searchParams.get('timeZone')).toBe('Europe/Kyiv')
  })

  test('burndown fails on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(409, 'SPRINT_STATE'))

    await expect(
      sprintsService.burndown('ada-lab', 'WEB', FIRST_SPRINT.id, 'UTC'),
    ).rejects.toThrow()
  })

  test('remove deletes one sprint by its id', async () => {
    const fetchMock = stubFetchHandler(() => new Response(null, { status: 204 }))

    await sprintsService.remove('ada-lab', 'WEB', FIRST_SPRINT.id)

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(countRequests(fetchMock, `${SPRINTS_PATH}/${FIRST_SPRINT.id}`)).toBe(1)
    expect(sent?.method).toBe('DELETE')
  })
})
