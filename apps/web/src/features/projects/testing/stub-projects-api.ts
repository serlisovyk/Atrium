import {
  createProjectRequestSchema,
  deleteProjectRequestSchema,
  projectParamsSchema,
  updateProjectRequestSchema,
  type Member,
  type Project,
  type Workspace,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { MEMBERS } from '@features/members/testing'
import { WORKSPACE, answerWorkspaces } from '@features/workspaces/testing'
import { PROJECT, SECOND_PROJECT } from './project.fixture'

const PROJECTS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects(?:\/([^/]+)(?:\/(archive|restore))?)?$/

const MEMBERS_PATH_PATTERN = /^\/api\/v1\/workspaces\/[^/]+\/members$/

interface StubProjectsApiOptions {
  members?: readonly Member[]
}

export function stubProjectsApi(
  workspace: Workspace = WORKSPACE,
  initialProjects: readonly Project[] = [PROJECT, SECOND_PROJECT],
  options: StubProjectsApiOptions = {},
) {
  const { members = MEMBERS } = options

  let projects = [...initialProjects]

  let isListFailing = false

  const replaceProject = (project: Project) => {
    projects = projects.map((candidate) =>
      candidate.id === project.id ? project : candidate,
    )
  }

  const fetchMock = stubFetchHandler(async (request) => {
    const { pathname } = new URL(request.url)

    if (request.method === 'GET' && MEMBERS_PATH_PATTERN.test(pathname)) {
      return Response.json({ members })
    }

    const match = PROJECTS_PATH_PATTERN.exec(pathname)

    if (!match) {
      return (
        answerWorkspaces(request, [workspace]) ?? Response.json({}, { status: 401 })
      )
    }

    const [, encodedKey, action] = match

    if (request.method === 'POST' && encodedKey === undefined) {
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

    if (request.method === 'GET') return Response.json({ project })

    if (request.method === 'DELETE') {
      const body = deleteProjectRequestSchema.parse(await request.clone().json())

      if (body.key !== project.key) {
        return errorResponse(400, 'VALIDATION_FAILED', { key: 'INVALID' })
      }

      projects = projects.filter((candidate) => candidate.id !== project.id)

      return new Response(null, { status: 204 })
    }

    if (action) {
      const archivedAt = action === 'archive' ? new Date().toISOString() : null
      const changed = { ...project, archivedAt }

      replaceProject(changed)

      return Response.json({ project: changed })
    }

    if (project.archivedAt !== null) {
      return errorResponse(409, 'PROJECT_ARCHIVED')
    }

    const changes = updateProjectRequestSchema.parse(await request.clone().json())
    const changed = { ...project, ...changes }

    replaceProject(changed)

    return Response.json({ project: changed })
  })

  const failList = (isFailing: boolean) => {
    isListFailing = isFailing
  }

  return { fetchMock, failList }
}
