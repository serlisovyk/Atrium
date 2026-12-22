import {
  addProjectGuestRequestSchema,
  createProjectRequestSchema,
  deleteProjectRequestSchema,
  projectParamsSchema,
  updateProjectRequestSchema,
  WORKSPACE_ROLE,
  type Member,
  type Project,
  type ProjectGuest,
  type Workspace,
} from '@atrium/shared'
import { answerUpload } from '@shared/testing/answer-upload'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { MEMBERS, toProjectMember } from '@features/members/testing'
import { ICON_URL, WORKSPACE, answerWorkspaces } from '@features/workspaces/testing'
import { PROJECT, SAMPLE_PROJECT, SECOND_PROJECT } from './project.fixture'

const PROJECTS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects(?:\/([^/]+)(?:\/(archive|restore|guests|icon)(?:\/([^/]+))?)?)?$/

const MEMBERS_PATH_PATTERN = /^\/api\/v1\/workspaces\/[^/]+\/members$/

const PROJECT_MEMBERS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/[^/]+\/members$/

interface StubProjectsApiOptions {
  members?: readonly Member[]
  guests?: Readonly<Record<string, readonly ProjectGuest[]>>
  countTasks?: (key: string) => number
  isSaved?: (project: Project) => boolean
}

export function stubProjectsApi(
  workspace: Workspace = WORKSPACE,
  initialProjects: readonly Project[] = [PROJECT, SECOND_PROJECT],
  options: StubProjectsApiOptions = {},
) {
  const {
    members = MEMBERS,
    guests: initialGuests = {},
    countTasks = () => 0,
    isSaved = () => false,
  } = options

  let projects = [...initialProjects]

  const guestsByKey = new Map(Object.entries(initialGuests))

  let isListFailing = false
  let sampleFailureCode: string | undefined

  let areGuestsFailing = false
  let guestsGate: Promise<undefined> | undefined

  const guestsOf = (key: string) => guestsByKey.get(key) ?? []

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

    if (request.method === 'GET' && PROJECT_MEMBERS_PATH_PATTERN.test(pathname)) {
      const { searchParams } = new URL(request.url)

      const query = searchParams.get('query') ?? ''

      const cursor = searchParams.get('cursor')

      const pageSize = Number(searchParams.get('pageSize') ?? 20)

      const found = members
        .filter(({ name }) => name.toLowerCase().includes(query.toLowerCase()))
        .map(toProjectMember)

      const start = cursor
        ? found.findIndex(({ userId }) => userId === cursor) + 1
        : 0

      const page = found.slice(start, start + pageSize)

      const isLast = start + pageSize >= found.length

      return Response.json({
        members: page,
        nextCursor: isLast ? null : (page.at(-1)?.userId ?? null),
      })
    }

    const match = PROJECTS_PATH_PATTERN.exec(pathname)

    if (!match) {
      return (
        answerWorkspaces(request, [workspace]) ??
        answerUpload(request) ??
        Response.json({}, { status: 401 })
      )
    }

    const [, encodedKey, action, encodedUserId] = match

    if (request.method === 'POST' && encodedKey === 'sample') {
      if (sampleFailureCode) {
        return errorResponse(
          sampleFailureCode === 'INTERNAL' ? 500 : 409,
          sampleFailureCode,
        )
      }

      const sample = { ...SAMPLE_PROJECT, id: crypto.randomUUID() }

      projects.push(sample)

      return Response.json(
        { project: { ...sample, isSaved: false } },
        { status: 201 },
      )
    }

    if (request.method === 'POST' && encodedKey === undefined) {
      const body = createProjectRequestSchema.parse(await request.clone().json())

      if (projects.some(({ key }) => key === body.key)) {
        return errorResponse(409, 'CONFLICT', { key: 'KEY_TAKEN' })
      }

      const { copyStatusesFrom } = body

      if (
        copyStatusesFrom !== undefined &&
        !projects.some(({ key }) => key === copyStatusesFrom)
      ) {
        return errorResponse(400, 'VALIDATION_FAILED', {
          copyStatusesFrom: 'INVALID',
        })
      }

      const project: Project = {
        ...PROJECT,
        ...body,
        id: crypto.randomUUID(),
        archivedAt: null,
      }

      projects.push(project)

      return Response.json(
        { project: { ...project, isSaved: false } },
        { status: 201 },
      )
    }

    if (encodedKey === undefined && isListFailing) {
      return errorResponse(500, 'INTERNAL')
    }

    if (encodedKey === undefined) {
      return Response.json({
        projects: projects.map((project) => ({
          ...project,
          isSaved: isSaved(project),
          taskCount: countTasks(project.key),
        })),
      })
    }

    const key = decodeURIComponent(encodedKey)

    if (!projectParamsSchema.shape.key.safeParse(key).success) {
      return errorResponse(400, 'VALIDATION_FAILED', { key: 'INVALID' })
    }

    const project = projects.find((candidate) => candidate.key === key)

    if (!project) return errorResponse(404, 'NOT_FOUND')

    if (action === 'guests') {
      await guestsGate

      if (areGuestsFailing) return errorResponse(500, 'INTERNAL')

      if (request.method === 'GET') {
        return Response.json({ guests: guestsOf(key) })
      }

      if (request.method === 'DELETE') {
        const userId = decodeURIComponent(encodedUserId ?? '')

        if (!guestsOf(key).some((guest) => guest.userId === userId)) {
          return errorResponse(404, 'NOT_FOUND')
        }

        guestsByKey.set(
          key,
          guestsOf(key).filter((guest) => guest.userId !== userId),
        )

        return new Response(null, { status: 204 })
      }

      const { userId } = addProjectGuestRequestSchema.parse(
        await request.clone().json(),
      )
      const member = members.find((candidate) => candidate.userId === userId)

      if (!member) return errorResponse(404, 'NOT_FOUND')

      const isGuest = member.role === WORKSPACE_ROLE.GUEST

      if (!isGuest) return errorResponse(422, 'NOT_A_GUEST')

      if (guestsOf(key).some((guest) => guest.userId === userId)) {
        return errorResponse(409, 'CONFLICT')
      }

      const guest: ProjectGuest = {
        userId,
        name: member.name,
        avatarUrl: null,
        email: member.email,
        addedAt: new Date().toISOString(),
      }

      guestsByKey.set(key, [...guestsOf(key), guest])

      return Response.json({ guest }, { status: 201 })
    }

    if (request.method === 'GET') {
      return Response.json({ project: { ...project, isSaved: isSaved(project) } })
    }

    if (action === 'icon') {
      if (project.archivedAt !== null) {
        return errorResponse(409, 'PROJECT_ARCHIVED')
      }

      const iconUrl = request.method === 'PUT' ? ICON_URL : null
      const changed = { ...project, iconUrl }

      replaceProject(changed)

      if (!iconUrl) return new Response(null, { status: 204 })

      return Response.json({ project: { ...changed, isSaved: false } })
    }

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

      return Response.json({ project: { ...changed, isSaved: false } })
    }

    if (project.archivedAt !== null) {
      return errorResponse(409, 'PROJECT_ARCHIVED')
    }

    const changes = updateProjectRequestSchema.parse(await request.clone().json())
    const changed = { ...project, ...changes }

    replaceProject(changed)

    return Response.json({ project: { ...changed, isSaved: false } })
  })

  const failList = (isFailing: boolean) => {
    isListFailing = isFailing
  }

  const failSample = (code: string | undefined) => {
    sampleFailureCode = code
  }

  const failGuests = (isFailing: boolean) => {
    areGuestsFailing = isFailing
  }

  const holdGuests = () => {
    const { promise, resolve } = Promise.withResolvers<undefined>()

    guestsGate = promise

    return () => {
      resolve(undefined)
    }
  }

  return { fetchMock, failList, failSample, failGuests, holdGuests }
}
