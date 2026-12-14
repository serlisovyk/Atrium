import type {
  Project,
  ProjectAnalyticsResponse,
  ProjectWorkloadResponse,
  Sprint,
  Task,
  Workspace,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { PROJECT } from '@features/projects/testing'
import { stubSprintsApi } from '@features/sprints/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { ANALYTICS, WORKLOAD } from './analytics.fixture'

const ANALYTICS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/[^/]+\/analytics(\/workload)?$/

const MANAGER_ROLES: readonly string[] = ['owner', 'admin']

interface StubAnalyticsApiOptions {
  analytics?: ProjectAnalyticsResponse
  workload?: ProjectWorkloadResponse
  sprints?: readonly Sprint[]
  tasks?: readonly Task[]
}

export function stubAnalyticsApi(
  workspace: Workspace = WORKSPACE,
  projects: readonly Project[] = [PROJECT],
  options: StubAnalyticsApiOptions = {},
) {
  const { analytics = ANALYTICS, workload = WORKLOAD, sprints, tasks } = options

  const sprintsApi = stubSprintsApi(workspace, projects, { sprints, tasks })

  let isAnalyticsFailing = false
  let isWorkloadFailing = false

  const fetchMock = stubFetchHandler((request) => {
    const { pathname, searchParams } = new URL(request.url)

    const match = ANALYTICS_PATH_PATTERN.exec(pathname)

    if (!match) return sprintsApi.fetchMock(request)

    const weeks = Number(
      searchParams.get('weeks') ?? analytics.analytics.period.weeks,
    )

    if (match[1] === undefined) {
      if (isAnalyticsFailing) return errorResponse(500, 'INTERNAL')

      const period = { ...analytics.analytics.period, weeks }

      return Response.json({ analytics: { ...analytics.analytics, period } })
    }

    if (!MANAGER_ROLES.includes(workspace.role)) {
      return errorResponse(404, 'NOT_FOUND')
    }

    if (isWorkloadFailing) return errorResponse(500, 'INTERNAL')

    const period = { ...workload.workload.period, weeks }

    return Response.json({ workload: { ...workload.workload, period } })
  })

  const failAnalytics = (isFailing: boolean) => {
    isAnalyticsFailing = isFailing
  }

  const failWorkload = (isFailing: boolean) => {
    isWorkloadFailing = isFailing
  }

  return { ...sprintsApi, fetchMock, failAnalytics, failWorkload }
}
