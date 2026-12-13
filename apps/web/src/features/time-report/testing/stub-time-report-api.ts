import type { Project, Sprint, Task, TimeReport, Workspace } from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { PROJECT } from '@features/projects/testing'
import { stubSprintsApi } from '@features/sprints/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { PERIOD_TIME_REPORT, SPRINT_TIME_REPORT } from './time-report.fixture'

const SPRINT_REPORT_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/[^/]+\/sprints\/[^/]+\/time-report$/

const PERIOD_REPORT_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/[^/]+\/time-report$/

const ALL_PEOPLE_ROLES: readonly string[] = ['owner', 'admin']

interface StubTimeReportApiOptions {
  sprints?: readonly Sprint[]
  tasks?: readonly Task[]
  sprintReport?: TimeReport
  periodReport?: TimeReport
}

export function stubTimeReportApi(
  workspace: Workspace = WORKSPACE,
  projects: readonly Project[] = [PROJECT],
  options: StubTimeReportApiOptions = {},
) {
  const {
    sprints,
    tasks,
    sprintReport = SPRINT_TIME_REPORT,
    periodReport = PERIOD_TIME_REPORT,
  } = options

  const sprintsApi = stubSprintsApi(workspace, projects, { sprints, tasks })

  let areReportsFailing = false

  const forRole = (report: TimeReport): TimeReport => {
    if (ALL_PEOPLE_ROLES.includes(workspace.role)) return report

    const people = report.people.filter(({ userId }) => {
      return userId === AUTH_RESPONSE.user.id
    })

    return { ...report, people }
  }

  const fetchMock = stubFetchHandler((request) => {
    const { pathname, searchParams } = new URL(request.url)

    const isSprintReport = SPRINT_REPORT_PATH_PATTERN.test(pathname)
    const isPeriodReport = PERIOD_REPORT_PATH_PATTERN.test(pathname)

    if (!isSprintReport && !isPeriodReport) return sprintsApi.fetchMock(request)

    if (areReportsFailing) return errorResponse(500, 'INTERNAL')

    if (isSprintReport) return Response.json({ report: forRole(sprintReport) })

    const period = {
      from: searchParams.get('from') ?? periodReport.period.from,
      to: searchParams.get('to') ?? periodReport.period.to,
      timeZone: null,
    }

    return Response.json({ report: forRole({ ...periodReport, period }) })
  })

  const failReports = (isFailing: boolean) => {
    areReportsFailing = isFailing
  }

  return { ...sprintsApi, fetchMock, failReports }
}
