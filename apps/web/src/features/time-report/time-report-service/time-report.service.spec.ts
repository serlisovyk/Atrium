import { describe, expect, test } from 'vitest'
import { countRequests } from '@shared/testing/count-requests'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PERIOD_TIME_REPORT, SPRINT_TIME_REPORT } from '../testing'
import { timeReportService } from './time-report.service'

const PROJECT_PATH = '/api/v1/workspaces/ada-lab/projects/WEB'

const SPRINT_ID = SPRINT_TIME_REPORT.sprint?.id ?? ''

describe('timeReportService', () => {
  test('sprint gets the report of one sprint with the time zone', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ report: SPRINT_TIME_REPORT }),
    )

    await expect(
      timeReportService.sprint('ada-lab', 'WEB', SPRINT_ID, 'Europe/Kyiv'),
    ).resolves.toEqual({ report: SPRINT_TIME_REPORT })

    const [sent] = fetchMock.mock.calls[0] ?? []

    expect(
      countRequests(fetchMock, `${PROJECT_PATH}/sprints/${SPRINT_ID}/time-report`),
    ).toBe(1)
    expect(new URL(sent?.url ?? '').searchParams.get('tz')).toBe('Europe/Kyiv')
  })

  test('period gets the report of the project with both days', async () => {
    const fetchMock = stubFetchHandler(() =>
      Response.json({ report: PERIOD_TIME_REPORT }),
    )

    const days = { from: '2026-11-14', to: '2026-12-13' }

    await expect(timeReportService.period('ada-lab', 'WEB', days)).resolves.toEqual({
      report: PERIOD_TIME_REPORT,
    })

    const [sent] = fetchMock.mock.calls[0] ?? []

    const { searchParams } = new URL(sent?.url ?? '')

    expect(countRequests(fetchMock, `${PROJECT_PATH}/time-report`)).toBe(1)
    expect(searchParams.get('from')).toBe('2026-11-14')
    expect(searchParams.get('to')).toBe('2026-12-13')
  })

  test('both reports fail on a non-2xx answer', async () => {
    stubFetchHandler(() => errorResponse(409, 'SPRINT_STATE'))

    await expect(
      timeReportService.sprint('ada-lab', 'WEB', SPRINT_ID, 'UTC'),
    ).rejects.toThrow()
    await expect(
      timeReportService.period('ada-lab', 'WEB', {
        from: '2026-12-01',
        to: '2026-12-02',
      }),
    ).rejects.toThrow()
  })

  test('both reports reject a payload that is not a report', async () => {
    stubFetchHandler(() => Response.json({ report: { spentMinutes: 'a lot' } }))

    await expect(
      timeReportService.sprint('ada-lab', 'WEB', SPRINT_ID, 'UTC'),
    ).rejects.toThrow()
    await expect(
      timeReportService.period('ada-lab', 'WEB', {
        from: '2026-12-01',
        to: '2026-12-02',
      }),
    ).rejects.toThrow()
  })
})
