import {
  createTaskAttachmentRequestSchema,
  createWorkspaceFileRequestSchema,
  TASK_ATTACHMENTS_MAX,
  WORKSPACE_ROLE,
  type Project,
  type TaskAttachment,
  type Workspace,
} from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { errorResponse } from '@shared/testing/error-response'
import { LINKS_EXPIRE_AT } from './task-attachment.fixture'

const ATTACHMENTS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/tasks\/(\d+)\/attachments(?:\/([^/]+))?$/

const FILES_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/files(?:\/([^/]+)\/confirm)?$/

const STORAGE_URL = 'http://storage.test/atrium'

export function stubTaskAttachments(
  workspace: Workspace,
  projects: readonly Project[],
  initialAttachments: Readonly<Record<string, readonly TaskAttachment[]>>,
) {
  const attachments = new Map(Object.entries(initialAttachments))
  const files = new Map<string, { name: string; mime: string; size: number }>()

  let isFailing = false
  let areWritesFailing = false

  const startUpload = async (request: Request) => {
    const body = createWorkspaceFileRequestSchema.parse(await request.clone().json())

    const id = crypto.randomUUID()

    files.set(id, { name: body.name, mime: body.mime, size: body.size })

    return Response.json({
      file: { id, ...body, status: 'pending', createdAt: LINKS_EXPIRE_AT },
      upload: { url: STORAGE_URL, fields: { key: `tmp/${id}` } },
    })
  }

  const confirmUpload = (fileId: string) => {
    const file = files.get(fileId)

    if (!file) return errorResponse(404, 'NOT_FOUND')

    return Response.json({
      file: {
        id: fileId,
        purpose: 'attachment',
        ...file,
        status: 'ready',
        createdAt: LINKS_EXPIRE_AT,
      },
    })
  }

  const add = async (request: Request, taskKey: string) => {
    const current = attachments.get(taskKey) ?? []

    if (current.length >= TASK_ATTACHMENTS_MAX) {
      return errorResponse(409, 'TASK_ATTACHMENTS_LIMIT')
    }

    const { fileId } = createTaskAttachmentRequestSchema.parse(
      await request.clone().json(),
    )

    const file = files.get(fileId)

    if (!file) return errorResponse(404, 'NOT_FOUND')

    const attachment: TaskAttachment = {
      id: fileId,
      ...file,
      createdBy: {
        id: AUTH_RESPONSE.user.id,
        name: AUTH_RESPONSE.user.name,
        avatarUrl: null,
      },
      createdAt: new Date().toISOString(),
      url: `https://s3.test/${fileId}`,
      previewUrl: null,
      expiresAt: LINKS_EXPIRE_AT,
    }

    attachments.set(taskKey, [...current, attachment])

    return Response.json({ attachment }, { status: 201 })
  }

  const remove = (taskKey: string, attachmentId: string) => {
    const current = attachments.get(taskKey) ?? []
    const removed = current.find(({ id }) => id === attachmentId)

    if (!removed) return errorResponse(404, 'NOT_FOUND')

    const isForeign = removed.createdBy?.id !== AUTH_RESPONSE.user.id

    if (workspace.role === WORKSPACE_ROLE.GUEST && isForeign) {
      return errorResponse(403, 'FORBIDDEN')
    }

    attachments.set(
      taskKey,
      current.filter(({ id }) => id !== attachmentId),
    )

    return new Response(null, { status: 204 })
  }

  const handle = async (request: Request) => {
    const { pathname } = new URL(request.url)

    const fileMatch = FILES_PATH_PATTERN.exec(pathname)

    if (fileMatch) {
      const [, fileId] = fileMatch

      return fileId ? confirmUpload(fileId) : startUpload(request)
    }

    const match = ATTACHMENTS_PATH_PATTERN.exec(pathname)

    if (!match) return

    const [, key = '', number = '', attachmentId = ''] = match

    const project = projects.find((candidate) => candidate.key === key)

    if (!project) return errorResponse(404, 'NOT_FOUND')

    const taskKey = `${key}-${number}`

    if (request.method === 'GET') {
      if (isFailing) return errorResponse(500, 'INTERNAL')

      return Response.json({ attachments: attachments.get(taskKey) ?? [] })
    }

    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (areWritesFailing) return errorResponse(500, 'INTERNAL')

    if (request.method === 'POST') return add(request, taskKey)

    return remove(taskKey, attachmentId)
  }

  const countOf = (taskKey: string) => attachments.get(taskKey)?.length

  const setAttachments = (taskKey: string, next: readonly TaskAttachment[]) => {
    attachments.set(taskKey, next)
  }

  const failAttachments = (next: boolean) => {
    isFailing = next
  }

  const failAttachmentWrites = (next: boolean) => {
    areWritesFailing = next
  }

  return {
    handle,
    countOf,
    setAttachments,
    failAttachments,
    failAttachmentWrites,
  }
}
