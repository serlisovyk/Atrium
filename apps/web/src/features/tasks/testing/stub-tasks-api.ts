import {
  createTaskRequestSchema,
  moveTaskRequestSchema,
  OPEN_STATUS_CATEGORIES,
  statusPositionRequestSchema,
  updateTaskRequestSchema,
  WORKSPACE_ROLE,
  type Label,
  type Member,
  type Project,
  type Status,
  type Task,
  type TaskAttachment,
  type TaskFeedItem,
  type TimeEntry,
  type TaskTemplate,
  type TrashedTask,
  type Workspace,
} from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'
import { errorResponse } from '@shared/testing/error-response'
import { stubFetchHandler } from '@shared/testing/stub-fetch-handler'
import { OWNER_MEMBER } from '@features/members/testing'
import { PROJECT, SECOND_PROJECT, stubProjectsApi } from '@features/projects/testing'
import { WORKSPACE } from '@features/workspaces/testing'
import { filterBoardTasks, filterTasks, type TaskWatch } from './filter-tasks'
import { stubTaskAttachments } from './stub-task-attachments'
import { stubTaskFeed } from './stub-task-feed'
import { stubTaskTemplates, type NewTaskFields } from './stub-task-templates'
import { stubTimeEntries } from './stub-time-entries'
import { stubTaskLinks, type StubTaskLink } from './stub-task-links'
import { stubTaskTrash } from './stub-task-trash'
import { stubTimer } from './stub-timer'
import { STATUSES } from './task.fixture'

const TASKS_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/(tasks|statuses|board|labels)(?:\/(\d+))?$/

const MOVE_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/tasks\/(\d+)\/move$/

const POSITION_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/statuses\/([^/]+)\/position$/

const OPEN_CATEGORIES: readonly string[] = OPEN_STATUS_CATEGORIES

const NEW_TASK_CATEGORIES: readonly string[] = ['backlog', 'unstarted']

interface StubTasksApiOptions {
  tasks?: readonly Task[]
  statuses?: readonly Status[]
  projectStatuses?: Readonly<Record<string, readonly Status[]>>
  members?: readonly Member[]
  feed?: readonly TaskFeedItem[]
  labels?: readonly Label[]
  timeEntries?: readonly TimeEntry[]
  getActiveSprintId?: () => string | null
  templates?: readonly TaskTemplate[]
  links?: readonly StubTaskLink[]
  attachments?: Readonly<Record<string, readonly TaskAttachment[]>>
  trash?: readonly TrashedTask[]
  isTaskSaved?: (task: Task) => boolean
  isProjectSaved?: (project: Project) => boolean
  getWatch?: (task: Task) => TaskWatch
}

export function stubTasksApi(
  workspace: Workspace = WORKSPACE,
  projects: readonly Project[] = [PROJECT, SECOND_PROJECT],
  options: StubTasksApiOptions = {},
) {
  const {
    tasks: initialTasks = [],
    statuses: initialStatuses = STATUSES,
    projectStatuses,
    members,
    feed: initialFeed = [],
    labels: initialLabels = [],
    timeEntries: initialTimeEntries = [],
    getActiveSprintId = () => null,
    templates: initialTemplates = [],
    links: initialLinks = [],
    attachments: initialAttachments = {},
    trash: initialTrash = [],
    isTaskSaved = () => false,
    isProjectSaved,
    getWatch,
  } = options

  const projectsApi = stubProjectsApi(workspace, projects, {
    members,
    isSaved: isProjectSaved,
    countTasks: (key) =>
      tasks.filter((task) => task.key.startsWith(`${key}-`)).length,
  })
  const taskFeed = stubTaskFeed(workspace, projects, initialFeed, (key, number) =>
    tasks.some((task) => task.key === `${key}-${number}`),
  )

  let tasks = [...initialTasks]
  let labels = [...initialLabels]
  let statuses = [...initialStatuses]

  const timeEntries = stubTimeEntries(
    workspace,
    projects,
    initialTimeEntries,
    (key, number) => tasks.find((task) => task.key === `${key}-${number}`),
  )

  const timer = stubTimer(
    workspace,
    projects,
    (key, number) => tasks.find((task) => task.key === `${key}-${number}`),
    timeEntries.addEntry,
  )

  const taskLinks = stubTaskLinks(
    workspace,
    projects,
    initialLinks,
    (key) => tasks.find((task) => task.key === key),
    (task) => statuses.find(({ id }) => id === task.statusId)?.category ?? 'backlog',
  )

  const taskAttachments = stubTaskAttachments(
    workspace,
    projects,
    initialAttachments,
  )

  const taskTrash = stubTaskTrash(workspace, projects, initialTrash, (restored) => {
    tasks = [...tasks, ...restored]
  })

  let areTasksFailing = false
  let boardGate: Promise<undefined> | undefined
  let moveGate: Promise<undefined> | undefined
  let updateGate: Promise<undefined> | undefined
  let areStatusesFailing = false
  let isCreateFailing = false
  let isUpdateFailing = false
  let isRemoveFailing = false
  let areLabelsRejected = false
  let isMoveFailing = false

  const withProgress = (task: Task): Task => {
    const children = tasks.filter((item) => item.parentId === task.id)
    const childIds = children.map(({ id }) => id)

    const done = children.filter(({ statusId }) => {
      return statuses.find(({ id }) => id === statusId)?.category === 'done'
    })

    return {
      ...task,
      parentKey: tasks.find(({ id }) => id === task.parentId)?.key ?? null,
      subtaskProgress: { done: done.length, total: children.length },
      isBlocked: task.isBlocked || taskLinks.isBlocked(task),
      attachmentCount: taskAttachments.countOf(task.key) ?? task.attachmentCount,
      spentMinutes: timeEntries.sumOf([task.id]),
      spentWithSubtasksMinutes: timeEntries.sumOf([task.id, ...childIds]),
    }
  }

  const tasksOf = (key: string) =>
    tasks.filter((task) => task.key.startsWith(`${key}-`)).map(withProgress)

  const addTask = (key: string, fields: NewTaskFields): Task => {
    const nextNumber = Math.max(0, ...tasksOf(key).map((item) => item.number)) + 1
    const { statusId, ...rest } = fields

    const status = statuses.find(({ category }) =>
      NEW_TASK_CATEGORIES.includes(category),
    )

    const task: Task = {
      ...rest,
      id: crypto.randomUUID(),
      number: nextNumber,
      key: `${key}-${nextNumber}`,
      statusId: statusId ?? status?.id ?? '',
      creatorId: OWNER_MEMBER.userId,
      parentKey: tasks.find(({ id }) => id === rest.parentId)?.key ?? null,
      subtaskProgress: { done: 0, total: 0 },
      isBlocked: false,
      attachmentCount: 0,
      spentMinutes: 0,
      spentWithSubtasksMinutes: 0,
      sprintId: rest.sprintId ?? null,
      closedAt: null,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    }

    tasks = [...tasks, task]

    return task
  }

  const taskTemplates = stubTaskTemplates(
    workspace,
    projects,
    initialTemplates,
    () => (areLabelsRejected ? [] : labels.map(({ id }) => id)),
    addTask,
  )

  const canUpdate = (task: Task, fields: string[]) => {
    if (workspace.role !== WORKSPACE_ROLE.GUEST) return true

    const isStatusOnly = fields.every((field) => field === 'statusId')

    return isStatusOnly && task.assigneeId === AUTH_RESPONSE.user.id
  }

  const canRemove = (task: Task) => {
    if (workspace.role === WORKSPACE_ROLE.OWNER) return true

    if (workspace.role === WORKSPACE_ROLE.ADMIN) return true

    return (
      workspace.role === WORKSPACE_ROLE.MEMBER &&
      task.creatorId === AUTH_RESPONSE.user.id
    )
  }

  const moveTask = async (request: Request, project: Project, number: number) => {
    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    await moveGate

    if (isMoveFailing) return errorResponse(500, 'INTERNAL')

    const task = tasks.find((item) => {
      return item.key === `${project.key}-${number}`
    })

    if (!task) return errorResponse(404, 'NOT_FOUND')

    const isForeignTask = task.assigneeId !== AUTH_RESPONSE.user.id

    if (workspace.role === WORKSPACE_ROLE.GUEST && isForeignTask) {
      return errorResponse(403, 'FORBIDDEN')
    }

    const { statusId, beforeId, afterId } = moveTaskRequestSchema.parse(
      await request.clone().json(),
    )

    const rest = tasks.filter((item) => item.id !== task.id)
    const beforeIndex = rest.findIndex(({ id }) => id === beforeId)
    const afterIndex = rest.findIndex(({ id }) => id === afterId)

    const findIndex = () => {
      if (beforeIndex >= 0) return beforeIndex + 1

      if (afterIndex >= 0) return afterIndex

      return rest.length
    }

    const index = findIndex()

    const moved: Task = { ...task, statusId }

    tasks = [...rest.slice(0, index), moved, ...rest.slice(index)]

    return Response.json({
      task: { ...moved, isSaved: false, isWatching: false, watcherCount: 0 },
    })
  }

  const moveStatus = async (
    request: Request,
    project: Project,
    statusId: string,
  ) => {
    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    await moveGate

    if (isMoveFailing) return errorResponse(500, 'INTERNAL')

    const current = statuses.find(({ id }) => id === statusId)

    if (!current) return errorResponse(404, 'NOT_FOUND')

    const { afterId } = statusPositionRequestSchema.parse(
      await request.clone().json(),
    )

    const rest = statuses.filter(({ id }) => id !== current.id)
    const index =
      afterId === null ? 0 : rest.findIndex(({ id }) => id === afterId) + 1

    statuses = [...rest.slice(0, index), current, ...rest.slice(index)]

    return Response.json({ status: current })
  }

  const fetchMock = stubFetchHandler(async (request) => {
    const { pathname } = new URL(request.url)

    const feedResponse = await taskFeed.handle(request)

    if (feedResponse) return feedResponse

    const timeResponse = await timeEntries.handle(request)

    if (timeResponse) return timeResponse

    const timerResponse = await timer.handle(request)

    if (timerResponse) return timerResponse

    const trashResponse = taskTrash.handle(request)

    if (trashResponse) return trashResponse

    const attachmentsResponse = await taskAttachments.handle(request)

    if (attachmentsResponse) return attachmentsResponse

    const linksResponse = await taskLinks.handle(request)

    if (linksResponse) return linksResponse

    const templatesResponse = await taskTemplates.handle(request)

    if (templatesResponse) return templatesResponse

    const moveMatch = MOVE_PATH_PATTERN.exec(pathname)
    const positionMatch = POSITION_PATH_PATTERN.exec(pathname)

    if (moveMatch || positionMatch) {
      const [, key = '', target = ''] = moveMatch ?? positionMatch ?? []

      const project = projects.find((candidate) => candidate.key === key)

      if (!project) return errorResponse(404, 'NOT_FOUND')

      if (moveMatch) return moveTask(request, project, Number(target))

      return moveStatus(request, project, target)
    }

    const match = TASKS_PATH_PATTERN.exec(pathname)

    if (!match) return projectsApi.fetchMock(request)

    const [, key = '', resource, number] = match

    const project = projects.find((candidate) => candidate.key === key)

    if (!project) return errorResponse(404, 'NOT_FOUND')

    if (resource === 'board') {
      await boardGate

      if (areTasksFailing) return errorResponse(500, 'INTERNAL')

      const { searchParams } = new URL(request.url)

      const activeSprintId = project.sprintsEnabled ? getActiveSprintId() : null

      return Response.json({
        statuses: projectStatuses?.[key] ?? statuses,
        tasks: filterBoardTasks(tasksOf(key), searchParams, activeSprintId),
      })
    }

    if (resource === 'labels') {
      if (request.method !== 'GET') return errorResponse(404, 'NOT_FOUND')

      return Response.json({ labels })
    }

    if (resource === 'statuses') {
      if (areStatusesFailing) return errorResponse(500, 'INTERNAL')

      const projectStatusList = projectStatuses?.[key] ?? statuses

      return Response.json({ statuses: projectStatusList })
    }

    if (number !== undefined) {
      const task = tasksOf(key).find((item) => item.number === Number(number))

      if (!task) return errorResponse(404, 'NOT_FOUND')

      if (request.method === 'GET') {
        const links = taskLinks.readLinks(task)

        if (!links) return errorResponse(500, 'INTERNAL')

        return Response.json({
          task: { ...task, isSaved: false, isWatching: false, watcherCount: 0 },
          links,
        })
      }

      if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

      if (request.method === 'PATCH') {
        await updateGate

        if (isUpdateFailing) return errorResponse(500, 'INTERNAL')

        const body = updateTaskRequestSchema.parse(await request.clone().json())

        if (areLabelsRejected && body.labelIds !== undefined) {
          return errorResponse(400, 'BAD_REQUEST', { labelIds: 'INVALID' })
        }

        const { expectedUpdatedAt, ...changes } = body

        if (!canUpdate(task, Object.keys(changes))) {
          return errorResponse(403, 'FORBIDDEN')
        }

        const isStale =
          expectedUpdatedAt !== undefined && expectedUpdatedAt !== task.updatedAt

        if (isStale) {
          return errorResponse(409, 'TASK_EDIT_CONFLICT', {
            task: { ...task, isSaved: false, isWatching: false, watcherCount: 0 },
          })
        }

        const updated: Task = {
          ...task,
          ...changes,
          updatedAt: new Date(Date.parse(task.updatedAt) + 1000).toISOString(),
        }

        tasks = tasks.map((item) => (item.id === task.id ? updated : item))

        return Response.json({
          task: { ...updated, isSaved: false, isWatching: false, watcherCount: 0 },
        })
      }

      if (request.method === 'DELETE') {
        if (isRemoveFailing) return errorResponse(500, 'INTERNAL')

        if (!canRemove(task)) return errorResponse(403, 'FORBIDDEN')

        const subtasks = tasks.filter((item) => item.parentId === task.id)

        taskTrash.add(task, subtasks)
        tasks = tasks.filter(
          (item) => item.id !== task.id && item.parentId !== task.id,
        )

        return new Response(null, { status: 204 })
      }

      return errorResponse(404, 'NOT_FOUND')
    }

    if (request.method === 'GET') {
      if (areTasksFailing) return errorResponse(500, 'INTERNAL')

      const { searchParams } = new URL(request.url)

      return Response.json(
        filterTasks(tasksOf(key), searchParams, isTaskSaved, getWatch),
      )
    }

    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (request.method === 'POST') {
      if (isCreateFailing) return errorResponse(500, 'INTERNAL')

      const body = createTaskRequestSchema.parse(await request.clone().json())

      const { labelIds = [], ...fields } = body

      if (areLabelsRejected && labelIds.length > 0) {
        return errorResponse(400, 'BAD_REQUEST', { labelIds: 'INVALID' })
      }

      const task = addTask(key, { ...fields, labelIds })

      return Response.json(
        { task: { ...task, isSaved: false, isWatching: false, watcherCount: 0 } },
        { status: 201 },
      )
    }

    return errorResponse(404, 'NOT_FOUND')
  })

  const holdBoard = () => {
    const { promise, resolve } = Promise.withResolvers<undefined>()

    boardGate = promise

    return () => {
      resolve(undefined)
    }
  }

  const holdMove = () => {
    const { promise, resolve } = Promise.withResolvers<undefined>()

    moveGate = promise

    return () => {
      resolve(undefined)
    }
  }

  const holdUpdate = () => {
    const { promise, resolve } = Promise.withResolvers<undefined>()

    updateGate = promise

    return () => {
      resolve(undefined)
    }
  }

  const failMove = (isFailing: boolean) => {
    isMoveFailing = isFailing
  }

  const failTasks = (isFailing: boolean) => {
    areTasksFailing = isFailing
  }

  const failStatuses = (isFailing: boolean) => {
    areStatusesFailing = isFailing
  }

  const failCreate = (isFailing: boolean) => {
    isCreateFailing = isFailing
  }

  const failUpdate = (isFailing: boolean) => {
    isUpdateFailing = isFailing
  }

  const failRemove = (isFailing: boolean) => {
    isRemoveFailing = isFailing
  }

  const rejectLabels = (isRejecting: boolean) => {
    areLabelsRejected = isRejecting
  }

  const setLabels = (replacement: readonly Label[]) => {
    labels = [...replacement]
  }

  const releaseSprint = (sprintId: string) => {
    tasks = tasks.map((task) => {
      if (task.sprintId !== sprintId) return task

      return { ...task, sprintId: null }
    })
  }

  const tasksOfSprint = (sprintId: string) => {
    return tasks.filter((task) => task.sprintId === sprintId)
  }

  const closeSprint = (sprintId: string, moveTo: string | null) => {
    const openStatusIds = statuses
      .filter(({ category }) => OPEN_CATEGORIES.includes(category))
      .map(({ id }) => id)

    tasks = tasks.map((task) => {
      const isOpen = openStatusIds.includes(task.statusId)

      if (task.sprintId !== sprintId || !isOpen) return task

      return { ...task, sprintId: moveTo }
    })
  }

  const replaceTask = (replacement: Task) => {
    tasks = tasks.map((task) => (task.id === replacement.id ? replacement : task))
  }

  return {
    fetchMock,
    replaceTask,
    releaseSprint,
    tasksOfSprint,
    closeSprint,
    holdBoard,
    holdMove,
    holdUpdate,
    failMove,
    failTasks,
    failStatuses,
    failCreate,
    failUpdate,
    failRemove,
    failProjects: projectsApi.failList,
    failSample: projectsApi.failSample,
    failTrash: taskTrash.failTrash,
    failTrashWrites: taskTrash.failTrashWrites,
    setTrash: taskTrash.setTrash,
    rejectLabels,
    setTimeEntries: timeEntries.setEntries,
    failTimeEntries: timeEntries.failEntries,
    failTimeEntryWrites: timeEntries.failWrites,
    setTimer: timer.setTimer,
    failTimer: timer.failTimer,
    setLabels,
    setAttachments: taskAttachments.setAttachments,
    failAttachments: taskAttachments.failAttachments,
    failAttachmentWrites: taskAttachments.failAttachmentWrites,
    setLinks: taskLinks.setLinks,
    failLinks: taskLinks.failLinks,
    failLinkWrites: taskLinks.failWrites,
    holdLinkWrites: taskLinks.holdWrites,
    setTemplates: taskTemplates.setTemplates,
    failTemplates: taskTemplates.failTemplates,
    failTemplateSave: taskTemplates.failTemplateSave,
    setFeed: taskFeed.setFeed,
    failFeed: taskFeed.failFeed,
    failComment: taskFeed.failComment,
  }
}
