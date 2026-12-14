import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ANALYTICS, WORKLOAD } from '../testing'
import { analyticsService } from './analytics.service'

const ANALYTICS_PATH = '/api/v1/workspaces/ada-lab/projects/WEB/analytics'

describe('analyticsService', () => {
  test('summary gets the numbers of the project with the weeks and the time zone', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(ANALYTICS))

    await expect(
      analyticsService.summary('ada-lab', 'WEB', 4, 'Europe/Kyiv'),
    ).resolves.toEqual(ANALYTICS)

    const [sent] = fetchMock.mock.calls[0] ?? []

    const { searchParams } = new URL(sent?.url ?? '')

    expect(countRequests(fetchMock, ANALYTICS_PATH)).toBe(1)
    expect(searchParams.get('weeks')).toBe('4')
    expect(searchParams.get('tz')).toBe('Europe/Kyiv')
  })

  test('workload gets the people of the project with the weeks and the time zone', async () => {
    const fetchMock = stubFetchHandler(() => Response.json(WORKLOAD))

    await expect(
      analyticsService.workload('ada-lab', 'WEB', 26, 'UTC'),
    ).resolves.toEqual(WORKLOAD)

    const [sent] = fetchMock.mock.calls[0] ?? []

    const { searchParams } = new URL(sent?.url ?? '')

    expect(countRequests(fetchMock, `${ANALYTICS_PATH}/workload`)).toBe(1)
    expect(searchParams.get('weeks')).toBe('26')
    expect(searchParams.get('tz')).toBe('UTC')
  })

  test('both fail on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(404, 'NOT_FOUND'))

    await expect(
      analyticsService.summary('ada-lab', 'WEB', 8, 'UTC'),
    ).rejects.toThrow()
    await expect(
      analyticsService.workload('ada-lab', 'WEB', 8, 'UTC'),
    ).rejects.toThrow()
  })

  test('both reject a payload that is not what the contract says', async () => {
    stubFetchHandler(() => Response.json({ analytics: { tasks: 'many' } }))

    await expect(
      analyticsService.summary('ada-lab', 'WEB', 8, 'UTC'),
    ).rejects.toThrow()
    await expect(
      analyticsService.workload('ada-lab', 'WEB', 8, 'UTC'),
    ).rejects.toThrow()
  })
})
