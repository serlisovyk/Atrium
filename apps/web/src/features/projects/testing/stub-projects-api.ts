import {
  createProjectRequestSchema,
  projectParamsSchema,
  type Project,
  type Workspace,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { WORKSPACE, answerWorkspaces } from '@features/workspaces/testing'
import { PROJECT, SECOND_PROJECT } from './project.fixture'

const PROJECTS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects(?:\/([^/]+))?$/

export function stubProjectsApi(
  workspace: Workspace = WORKSPACE,
  initialProjects: readonly Project[] = [PROJECT, SECOND_PROJECT],
) {
  const projects = [...initialProjects]

  let isListFailing = false

  const fetchMock = stubFetchHandler(async (request) => {
    const { pathname } = new URL(request.url)
    const match = PROJECTS_PATH_PATTERN.exec(pathname)

    if (!match) {
      return (
        answerWorkspaces(request, [workspace]) ?? Response.json({}, { status: 401 })
      )
    }

    const [, encodedKey] = match

    if (request.method === 'POST') {
      const body = createProjectRequestSchema.parse(await request.clone().json())

      if (projects.some(({ key }) => key === body.key)) {
        return errorResponse(409, 'CONFLICT', { key: 'KEY_TAKEN' })
      }

      const project: Project = {
        ...PROJECT,
        ...body,
        id: crypto.randomUUID(),
        archivedAt: null,
      }

      projects.push(project)

      return Response.json({ project }, { status: 201 })
    }

    if (encodedKey === undefined && isListFailing) {
      return errorResponse(500, 'INTERNAL')
    }

    if (encodedKey === undefined) return Response.json({ projects })

    const key = decodeURIComponent(encodedKey)

    if (!projectParamsSchema.shape.key.safeParse(key).success) {
      return errorResponse(400, 'VALIDATION_FAILED', { key: 'INVALID' })
    }

    const project = projects.find((candidate) => candidate.key === key)

    if (!project) return errorResponse(404, 'NOT_FOUND')

    return Response.json({ project })
  })

  const failList = (isFailing: boolean) => {
    isListFailing = isFailing
  }

  return { fetchMock, failList }
}
