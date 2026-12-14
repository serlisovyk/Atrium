import {
  createTaskLinkRequestSchema,
  CLOSED_STATUS_CATEGORIES,
  FIELD_ERROR_CODE,
  TASK_LINK_GROUP,
  TASK_LINK_TYPE,
  WORKSPACE_ROLE,
  type Project,
  type Task,
  type TaskLink,
  type TaskLinkType,
  type TaskLinks,
  type StatusCategory,
  type Workspace,
} from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { errorResponse } from '@shared/testing/error-response'

const LINKS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/tasks\/(\d+)\/links(?:\/([^/]+))?$/

const CLOSED_CATEGORIES: readonly string[] = CLOSED_STATUS_CATEGORIES

export interface StubTaskLink {
  type: TaskLinkType
  from: string
  to: string
}

interface StoredTaskLink extends StubTaskLink {
  id: string
}

export function stubTaskLinks(
  workspace: Workspace,
  projects: readonly Project[],
  initialLinks: readonly StubTaskLink[],
  findTask: (key: string) => Task | undefined,
  getCategory: (task: Task) => StatusCategory,
) {
  let links: StoredTaskLink[] = initialLinks.map((link) => ({
    ...link,
    id: crypto.randomUUID(),
  }))

  let areLinksFailing = false
  let areWritesFailing = false
  let writeGate: Promise<undefined> | undefined

  const toItem = (link: StoredTaskLink, otherKey: string): TaskLink | undefined => {
    const other = findTask(otherKey)

    if (!other) return

    return {
      id: link.id,
      key: other.key,
      title: other.title,
      statusCategory: getCategory(other),
    }
  }

  const collect = (pick: (link: StoredTaskLink) => string | undefined) => {
    return links.flatMap((link) => {
      const otherKey = pick(link)

      const item = otherKey ? toItem(link, otherKey) : undefined

      return item ? [item] : []
    })
  }

  const linksOf = (task: Task): TaskLinks => ({
    [TASK_LINK_GROUP.BLOCKS]: collect((link) => {
      return link.type === TASK_LINK_TYPE.BLOCKS && link.from === task.key
        ? link.to
        : undefined
    }),
    [TASK_LINK_GROUP.BLOCKED_BY]: collect((link) => {
      return link.type === TASK_LINK_TYPE.BLOCKS && link.to === task.key
        ? link.from
        : undefined
    }),
    [TASK_LINK_GROUP.RELATES]: collect((link) => {
      if (link.type !== TASK_LINK_TYPE.RELATES) return

      if (link.from === task.key) return link.to

      return link.to === task.key ? link.from : undefined
    }),
    [TASK_LINK_GROUP.DUPLICATES]: collect((link) => {
      return link.type === TASK_LINK_TYPE.DUPLICATES && link.from === task.key
        ? link.to
        : undefined
    }),
    [TASK_LINK_GROUP.DUPLICATED_BY]: collect((link) => {
      return link.type === TASK_LINK_TYPE.DUPLICATES && link.to === task.key
        ? link.from
        : undefined
    }),
  })

  const isBlocked = (task: Task) => {
    return links.some((link) => {
      if (link.type !== TASK_LINK_TYPE.BLOCKS || link.to !== task.key) return false

      const blocker = findTask(link.from)

      return (
        blocker !== undefined && !CLOSED_CATEGORIES.includes(getCategory(blocker))
      )
    })
  }

  const isReachable = (from: string, target: string): boolean => {
    return links.some((link) => {
      if (link.type !== TASK_LINK_TYPE.BLOCKS || link.from !== from) return false

      return link.to === target || isReachable(link.to, target)
    })
  }

  const isLinked = (request: StubTaskLink) => {
    return links.some((link) => {
      if (link.type !== request.type) return false

      const isSame = link.from === request.from && link.to === request.to

      const isReversed = link.from === request.to && link.to === request.from

      return isSame || (request.type === TASK_LINK_TYPE.RELATES && isReversed)
    })
  }

  const canChange = (task: Task) => {
    if (workspace.role !== WORKSPACE_ROLE.GUEST) return true

    return task.assigneeId === AUTH_RESPONSE.user.id
  }

  const create = async (request: Request, project: Project, task: Task) => {
    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (!canChange(task)) return errorResponse(403, 'FORBIDDEN')

    await writeGate

    if (areWritesFailing) return errorResponse(500, 'INTERNAL')

    const body = createTaskLinkRequestSchema.parse(await request.clone().json())

    const target = findTask(body.taskKey)

    if (!target) return errorResponse(404, 'NOT_FOUND')

    const created: StubTaskLink = { type: body.type, from: task.key, to: target.key }

    if (task.key === target.key) {
      return errorResponse(422, 'UNPROCESSABLE', {
        taskKey: FIELD_ERROR_CODE.SAME_TASK,
      })
    }

    if (isLinked(created)) {
      return errorResponse(409, 'CONFLICT', {
        taskKey: FIELD_ERROR_CODE.ALREADY_LINKED,
      })
    }

    const isCycle =
      body.type === TASK_LINK_TYPE.BLOCKS && isReachable(target.key, task.key)

    if (isCycle) {
      return errorResponse(422, 'UNPROCESSABLE', {
        taskKey: FIELD_ERROR_CODE.LINK_CYCLE,
      })
    }

    links = [...links, { ...created, id: crypto.randomUUID() }]

    return Response.json({ links: linksOf(task) }, { status: 201 })
  }

  const remove = async (
    project: Project,
    task: Task,
    linkId: string | undefined,
  ) => {
    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (!canChange(task)) return errorResponse(403, 'FORBIDDEN')

    await writeGate

    if (areWritesFailing) return errorResponse(500, 'INTERNAL')

    const current = links.find((link) => {
      return link.id === linkId && (link.from === task.key || link.to === task.key)
    })

    if (!current) return errorResponse(404, 'NOT_FOUND')

    links = links.filter((link) => link.id !== current.id)

    return new Response(null, { status: 204 })
  }

  const handle = async (request: Request) => {
    const match = LINKS_PATH_PATTERN.exec(new URL(request.url).pathname)

    if (!match) return

    const [, key = '', number = '', linkId] = match

    const project = projects.find((candidate) => candidate.key === key)

    const task = findTask(`${key}-${number}`)

    if (!project || !task) return errorResponse(404, 'NOT_FOUND')

    if (request.method === 'POST') return create(request, project, task)

    if (request.method === 'DELETE') return remove(project, task, linkId)

    return errorResponse(404, 'NOT_FOUND')
  }

  const failLinks = (isFailing: boolean) => {
    areLinksFailing = isFailing
  }

  const failWrites = (isFailing: boolean) => {
    areWritesFailing = isFailing
  }

  const holdWrites = () => {
    const { promise, resolve } = Promise.withResolvers<undefined>()

    writeGate = promise

    return () => {
      resolve(undefined)
    }
  }

  const setLinks = (replacement: readonly StubTaskLink[]) => {
    links = replacement.map((link) => ({ ...link, id: crypto.randomUUID() }))
  }

  const readLinks = (task: Task) => {
    if (areLinksFailing) return

    return linksOf(task)
  }

  return {
    handle,
    isBlocked,
    readLinks,
    setLinks,
    failLinks,
    failWrites,
    holdWrites,
  }
}
