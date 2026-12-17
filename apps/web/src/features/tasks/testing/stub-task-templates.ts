import {
  createTaskFromTemplateRequestSchema,
  createTaskTemplateRequestSchema,
  TASK_TITLE_MAX_LENGTH,
  updateTaskTemplateRequestSchema,
  WORKSPACE_ROLE,
  type Project,
  type Task,
  type TaskTemplate,
  type Workspace,
} from '@atrium/shared'
import { errorResponse } from '@shared/testing/error-response'

const TEMPLATES_PATH_PATTERN =
  /^\/api\/v1\/workspaces\/[^/]+\/projects\/([^/]+)\/task-templates(?:\/([^/]+))?(\/tasks)?$/

export interface NewTaskFields extends Pick<
  Task,
  | 'title'
  | 'description'
  | 'assigneeId'
  | 'dueDate'
  | 'estimateMinutes'
  | 'priority'
  | 'points'
  | 'parentId'
  | 'labelIds'
> {
  statusId?: string | undefined
  sprintId?: string | null | undefined
}

type AddTask = (key: string, fields: NewTaskFields) => Task

const sortTemplates = (templates: readonly TaskTemplate[]) => {
  return templates.toSorted((first, second) => {
    return (
      first.name.localeCompare(second.name, 'uk', { sensitivity: 'base' }) ||
      first.id.localeCompare(second.id)
    )
  })
}

const isNameTaken = (
  templates: readonly TaskTemplate[],
  name: string,
  exceptId?: string,
) => {
  return templates.some((template) => {
    return (
      template.id !== exceptId && template.name.toLowerCase() === name.toLowerCase()
    )
  })
}

export function stubTaskTemplates(
  workspace: Workspace,
  projects: readonly Project[],
  initialTemplates: readonly TaskTemplate[],
  knownLabelIds: () => readonly string[],
  addTask: AddTask,
) {
  let templates = [...initialTemplates]

  let areTemplatesFailing = false
  let isSaveFailing = false

  const isManager =
    workspace.role === WORKSPACE_ROLE.OWNER ||
    workspace.role === WORKSPACE_ROLE.ADMIN

  const canCreateTask = workspace.role !== WORKSPACE_ROLE.GUEST

  const areLabelsUnknown = (labelIds: readonly string[]) => {
    const known = knownLabelIds()

    return labelIds.some((id) => !known.includes(id))
  }

  const labelsInvalid = () => {
    return errorResponse(400, 'VALIDATION_FAILED', { labelIds: 'INVALID' })
  }

  const write = async (
    request: Request,
    project: Project,
    templateId: string | undefined,
  ) => {
    if (!isManager) return errorResponse(403, 'FORBIDDEN')

    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    if (isSaveFailing) return errorResponse(500, 'INTERNAL')

    if (request.method === 'POST') {
      const body = createTaskTemplateRequestSchema.parse(
        await request.clone().json(),
      )

      if (isNameTaken(templates, body.name)) {
        return errorResponse(409, 'CONFLICT', { name: 'NAME_TAKEN' })
      }

      if (areLabelsUnknown(body.labelIds)) return labelsInvalid()

      const template: TaskTemplate = { ...body, id: crypto.randomUUID() }

      templates = [...templates, template]

      return Response.json({ template }, { status: 201 })
    }

    const current = templates.find(({ id }) => id === templateId)

    if (!current) return errorResponse(404, 'NOT_FOUND')

    if (request.method === 'DELETE') {
      templates = templates.filter(({ id }) => id !== current.id)

      return new Response(null, { status: 204 })
    }

    const changes = updateTaskTemplateRequestSchema.parse(
      await request.clone().json(),
    )

    if (
      changes.name !== undefined &&
      isNameTaken(templates, changes.name, current.id)
    ) {
      return errorResponse(409, 'CONFLICT', { name: 'NAME_TAKEN' })
    }

    if (changes.labelIds !== undefined && areLabelsUnknown(changes.labelIds)) {
      return labelsInvalid()
    }

    const changed: TaskTemplate = { ...current, ...changes }

    templates = templates.map((item) => (item.id === current.id ? changed : item))

    return Response.json({ template: changed })
  }

  const createTask = async (
    request: Request,
    project: Project,
    templateId: string | undefined,
  ) => {
    if (!canCreateTask) return errorResponse(403, 'FORBIDDEN')

    if (project.archivedAt !== null) return errorResponse(409, 'PROJECT_ARCHIVED')

    const template = templates.find(({ id }) => id === templateId)

    if (!template) return errorResponse(404, 'NOT_FOUND')

    if (isSaveFailing) return errorResponse(500, 'INTERNAL')

    const body = createTaskFromTemplateRequestSchema.parse(
      await request.clone().json(),
    )

    const labelIds = body.labelIds ?? template.labelIds

    if (areLabelsUnknown(labelIds)) return labelsInvalid()

    const title = [template.titlePrefix, body.title].filter(Boolean).join(' ')

    if (title.length > TASK_TITLE_MAX_LENGTH) {
      return errorResponse(400, 'VALIDATION_FAILED', { title: 'TOO_LONG' })
    }

    const task = addTask(project.key, {
      title,
      description: body.description ?? template.description,
      assigneeId: body.assigneeId ?? null,
      dueDate: body.dueDate ?? null,
      estimateMinutes:
        body.estimateMinutes === undefined
          ? template.estimateMinutes
          : body.estimateMinutes,
      priority: body.priority ?? template.priority,
      points: body.points === undefined ? template.points : body.points,
      parentId: body.parentId ?? null,
      labelIds: [...labelIds],
      statusId: body.statusId,
      sprintId: body.sprintId,
    })

    return Response.json(
      { task: { ...task, isSaved: false, isWatching: false, watcherCount: 0 } },
      { status: 201 },
    )
  }

  const handle = async (request: Request) => {
    const { pathname } = new URL(request.url)

    const match = TEMPLATES_PATH_PATTERN.exec(pathname)

    if (!match) return

    const [, key, templateId, tasksSuffix] = match

    const project = projects.find((candidate) => candidate.key === key)

    if (!project) return errorResponse(404, 'NOT_FOUND')

    if (tasksSuffix) return createTask(request, project, templateId)

    if (request.method === 'GET') {
      if (areTemplatesFailing) return errorResponse(500, 'INTERNAL')

      return Response.json({ templates: sortTemplates(templates) })
    }

    return write(request, project, templateId)
  }

  const setTemplates = (replacement: readonly TaskTemplate[]) => {
    templates = [...replacement]
  }

  const failTemplates = (isFailing: boolean) => {
    areTemplatesFailing = isFailing
  }

  const failTemplateSave = (isFailing: boolean) => {
    isSaveFailing = isFailing
  }

  return { handle, setTemplates, failTemplates, failTemplateSave }
}
