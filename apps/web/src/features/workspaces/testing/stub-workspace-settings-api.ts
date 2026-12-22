import {
  deleteWorkspaceRequestSchema,
  transferWorkspaceRequestSchema,
  updateWorkspaceRequestSchema,
  WORKSPACE_ROLE,
  type Member,
  type Workspace,
  type WorkspaceRole,
} from '@atrium/shared'
import { answerUpload } from '@shared/testing/answer-upload'
import { errorResponse } from '@shared/testing/error-response'
import { MEMBERS } from '@features/members/testing'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { ICON_URL, SECOND_WORKSPACE, WORKSPACE } from './workspace.fixture'

const WORKSPACE_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/([^/]+)(?:\/(members|transfer|icon))?$/

const WORKSPACES_PATH = '/api/v1/workspaces'

interface StubWorkspaceSettingsApiOptions {
  workspace?: Workspace
  otherWorkspaces?: readonly Workspace[]
  members?: readonly Member[]
  takenSlug?: string
}

export function stubWorkspaceSettingsApi(
  options: StubWorkspaceSettingsApiOptions = {},
) {
  const { takenSlug, otherWorkspaces = [SECOND_WORKSPACE] } = options

  let workspaces = [options.workspace ?? WORKSPACE, ...otherWorkspaces]
  let members = [...(options.members ?? MEMBERS)]

  const findWorkspace = (slug: string) =>
    workspaces.find((candidate) => candidate.slug === slug)

  const replaceWorkspace = (slug: string, workspace: Workspace) => {
    workspaces = workspaces.map((candidate) =>
      candidate.slug === slug ? workspace : candidate,
    )
  }

  const setRole = (slug: string, role: WorkspaceRole) => {
    const workspace = findWorkspace(slug)

    if (workspace) replaceWorkspace(slug, { ...workspace, role })
  }

  const changeWorkspace = (slug: string, changes: Partial<Workspace>) => {
    const workspace = findWorkspace(slug)

    if (workspace) replaceWorkspace(slug, { ...workspace, ...changes })
  }

  const removeWorkspace = (slug: string) => {
    workspaces = workspaces.filter((candidate) => candidate.slug !== slug)
  }

  const fetchMock = stubFetchHandler(async (request) => {
    const { pathname } = new URL(request.url)

    if (pathname === WORKSPACES_PATH) {
      return Response.json({ workspaces, lastWorkspaceSlug: null })
    }

    const match = WORKSPACE_PATH_PATTERN.exec(pathname)

    if (!match) {
      return answerUpload(request) ?? Response.json({}, { status: 401 })
    }

    const [, encodedSlug = '', child] = match
    const slug = decodeURIComponent(encodedSlug)
    const workspace = findWorkspace(slug)

    if (!workspace) return errorResponse(404, 'NOT_FOUND')

    if (child === 'members') return Response.json({ members })

    if (child === 'icon') {
      const iconUrl = request.method === 'PUT' ? ICON_URL : null
      const updatedWorkspace = { ...workspace, iconUrl }

      replaceWorkspace(slug, updatedWorkspace)

      if (!iconUrl) return new Response(null, { status: 204 })

      return Response.json({ workspace: updatedWorkspace })
    }

    const body: unknown =
      request.method === 'GET' ? undefined : await request.clone().json()

    if (child === 'transfer') {
      const { userId } = transferWorkspaceRequestSchema.parse(body)
      const updatedWorkspace = { ...workspace, role: WORKSPACE_ROLE.ADMIN }

      members = members.map((member) => {
        if (member.userId === userId) {
          return { ...member, role: WORKSPACE_ROLE.OWNER }
        }

        if (member.role === WORKSPACE_ROLE.OWNER) {
          return { ...member, role: WORKSPACE_ROLE.ADMIN }
        }

        return member
      })
      replaceWorkspace(slug, updatedWorkspace)

      return Response.json({ workspace: updatedWorkspace })
    }

    if (request.method === 'PATCH') {
      const changes = updateWorkspaceRequestSchema.parse(body)

      if (changes.slug && changes.slug === takenSlug) {
        return errorResponse(409, 'CONFLICT', { slug: 'SLUG_TAKEN' })
      }

      const updatedWorkspace = { ...workspace, ...changes }

      replaceWorkspace(slug, updatedWorkspace)

      return Response.json({ workspace: updatedWorkspace })
    }

    if (request.method === 'DELETE') {
      const { name } = deleteWorkspaceRequestSchema.parse(body)

      if (name !== workspace.name) {
        return errorResponse(400, 'VALIDATION_FAILED', { name: 'INVALID' })
      }

      workspaces = workspaces.filter((candidate) => candidate.slug !== slug)

      return new Response(null, { status: 204 })
    }

    return Response.json({ workspace })
  })

  return { fetchMock, setRole, changeWorkspace, removeWorkspace }
}
