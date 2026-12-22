import {
  taskCommentRequestSchema,
  TASK_FEED_CURSOR_SEPARATOR,
  TASK_FEED_ITEM_KIND,
  WORKSPACE_ROLE,
  type Project,
  type TaskComment,
  type TaskFeedItem,
  type Workspace,
} from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { errorResponse } from '@shared/testing/error-response'

const FEED_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/tasks\/(\d+)\/(feed|comments)(?:\/([^/]+))?$/

const FEED_PAGE_SIZE = 30

const COMMENTS_TASK_ID = 'b0000000-0000-4000-8000-000000000001'

const toCursor = ({ createdAt, id }: TaskFeedItem) => {
  return `${createdAt}${TASK_FEED_CURSOR_SEPARATOR}${id}`
}

const newestFirst = (first: TaskFeedItem, second: TaskFeedItem) => {
  return toCursor(second).localeCompare(toCursor(first))
}

export function stubTaskFeed(
  workspace: Workspace,
  projects: readonly Project[],
  initialItems: readonly TaskFeedItem[],
  hasTask: (key: string, number: number) => boolean,
) {
  let items = [...initialItems]

  let isFeedFailing = false
  let isCommentFailing = false

  const readFeed = (url: URL) => {
    if (isFeedFailing) return errorResponse(500, 'INTERNAL')

    const cursor = url.searchParams.get('cursor')
    const limit = Number(url.searchParams.get('limit') ?? FEED_PAGE_SIZE)

    const sorted = [...items].sort(newestFirst)
    const rest = sorted.filter((item) => cursor === null || toCursor(item) < cursor)
    const page = rest.slice(0, limit)
    const lastItem = page.at(-1)

    const hasMore = rest.length > page.length

    return Response.json({
      items: page,
      nextCursor: hasMore && lastItem ? toCursor(lastItem) : null,
    })
  }

  const toComment = (item: TaskFeedItem): TaskComment => {
    if (item.kind !== TASK_FEED_ITEM_KIND.COMMENT) throw new Error('Not a comment')

    return {
      id: item.id,
      taskId: COMMENTS_TASK_ID,
      authorId: item.author?.id ?? '',
      body: item.body,
      createdAt: item.createdAt,
      editedAt: item.editedAt,
    }
  }

  const findComment = (commentId: string | undefined) => {
    return items.find(
      (item) => item.kind === TASK_FEED_ITEM_KIND.COMMENT && item.id === commentId,
    )
  }

  const isManager =
    workspace.role === WORKSPACE_ROLE.OWNER ||
    workspace.role === WORKSPACE_ROLE.ADMIN

  const writeComment = async (
    request: Request,
    project: Project,
    commentId: string | undefined,
  ) => {
    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (isCommentFailing) return errorResponse(500, 'INTERNAL')

    if (request.method === 'POST') {
      const { body } = taskCommentRequestSchema.parse(await request.clone().json())

      const comment: TaskFeedItem = {
        kind: TASK_FEED_ITEM_KIND.COMMENT,
        id: crypto.randomUUID(),
        createdAt: new Date().toISOString(),
        editedAt: null,
        author: {
          id: AUTH_RESPONSE.user.id,
          name: AUTH_RESPONSE.user.name,
          avatarUrl: null,
        },
        body,
      }

      items = [...items, comment]

      return Response.json({ comment: toComment(comment) }, { status: 201 })
    }

    const current = findComment(commentId)

    if (current?.kind !== TASK_FEED_ITEM_KIND.COMMENT) {
      return errorResponse(404, 'NOT_FOUND')
    }

    const isAuthor = current.author?.id === AUTH_RESPONSE.user.id

    if (request.method === 'PATCH') {
      if (!isAuthor) return errorResponse(403, 'FORBIDDEN')

      const { body } = taskCommentRequestSchema.parse(await request.clone().json())

      const edited: TaskFeedItem = {
        ...current,
        body,
        editedAt: new Date().toISOString(),
      }

      items = items.map((item) => (item.id === current.id ? edited : item))

      return Response.json({ comment: toComment(edited) })
    }

    if (!isAuthor && !isManager) return errorResponse(403, 'FORBIDDEN')

    items = items.filter((item) => item.id !== current.id)

    return new Response(null, { status: 204 })
  }

  const handle = async (request: Request) => {
    const url = new URL(request.url)

    const match = FEED_PATH_PATTERN.exec(url.pathname)

    if (!match) return

    const [, key = '', number = '', resource, commentId] = match

    const project = projects.find((candidate) => candidate.key === key)

    if (!project || !hasTask(key, Number(number))) {
      return errorResponse(404, 'NOT_FOUND')
    }

    if (resource === 'feed') return readFeed(url)

    return writeComment(request, project, commentId)
  }

  const setFeed = (replacement: readonly TaskFeedItem[]) => {
    items = [...replacement]
  }

  const failFeed = (isFailing: boolean) => {
    isFeedFailing = isFailing
  }

  const failComment = (isFailing: boolean) => {
    isCommentFailing = isFailing
  }

  return { handle, setFeed, failFeed, failComment }
}
