import {
  createLabelRequestSchema,
  createProjectRequestSchema,
  createSprintRequestSchema,
  createTaskRequestSchema,
  createTaskTemplateRequestSchema,
  TASK_KEY_SEPARATOR,
  createTimeEntryRequestSchema,
  updateTaskRequestSchema,
  type TaskLinkType,
} from '@atrium/shared'
import { LabelsService } from '@modules/tracker/labels'
import { ProjectGuestsService, ProjectsService } from '@modules/tracker/projects'
import { SprintsService } from '@modules/tracker/sprints'
import { StatusesService } from '@modules/tracker/statuses'
import { TaskTemplatesService } from '@modules/tracker/task-templates'
import { TasksService } from '@modules/tracker/tasks'
import { TaskCommentsService } from '@modules/tracker/tasks/comments'
import { TaskLinkingService } from '@modules/tracker/tasks/linking'
import { TaskTimeEntriesService } from '@modules/tracker/tasks/time-entries'
import type { WorkspaceContext } from '@modules/workspaces/access'
import { findDemoContext } from './demo-workspaces.utils'
import { withoutUndefined } from './demo.utils'
import { STATUS } from './tracker.constants'
import type {
  DemoContext,
  DemoLabelSpec,
  DemoProject,
  DemoProjectSpec,
  DemoSprintSpec,
  DemoTaskChanges,
  DemoTaskFields,
  DemoTaskRef,
  DemoTemplateSpec,
} from './demo.types'

function findPersonId(
  demo: DemoContext,
  key: string | undefined,
): string | undefined {
  if (!key) return

  return demo.registry.person(key).id
}

function takeId(
  ids: ReadonlyMap<string, string>,
  name: string,
  kind: string,
): string {
  const id = ids.get(name)

  if (!id) throw new Error(`The demo ${kind} "${name}" does not exist`)

  return id
}

function findStatusId(
  project: DemoProject,
  name: string | undefined,
): string | undefined {
  if (!name) return

  return takeId(project.statuses, name, 'status')
}

function findLabelIds(
  project: DemoProject,
  names: readonly string[] | undefined,
): string[] | undefined {
  if (!names) return

  return names.map((name) => takeId(project.labels, name, 'label'))
}

function findSprintId(
  project: DemoProject,
  number: number | null | undefined,
): string | null | undefined {
  if (number === undefined) return

  if (number === null) return null

  const id = project.sprints.get(number)

  if (!id) throw new Error(`The demo sprint ${number} does not exist`)

  return id
}

function findParentId(
  project: DemoProject,
  title: string | undefined,
): string | undefined {
  if (!title) return

  return takeDemoTask(project, title).id
}

export function takeDemoTask(project: DemoProject, title: string): DemoTaskRef {
  const task = project.tasks.get(title)

  if (!task) throw new Error(`The demo task "${title}" does not exist`)

  return task
}

export async function findProjectContext(
  project: DemoProject,
  who: string,
): Promise<WorkspaceContext> {
  const known = project.contexts.get(who)

  if (known) return known

  const { demo, workspaceKey } = project

  const { slug } = demo.registry.workspace(workspaceKey)

  const context = await findDemoContext(demo, demo.registry.person(who), slug)

  project.contexts.set(who, context)

  return context
}

export async function loadDemoStatuses(project: DemoProject): Promise<void> {
  const rows = await project.demo.get(StatusesService).findAll(project.id)

  project.statuses.clear()

  for (const { id, name } of rows) {
    project.statuses.set(name, id)
  }
}

export async function createDemoProject(
  demo: DemoContext,
  spec: DemoProjectSpec,
): Promise<DemoProject> {
  const { workspaceKey, by, key, name, description } = spec

  const person = demo.registry.person(by)

  const { slug } = demo.registry.workspace(workspaceKey)

  const context = await findDemoContext(demo, person, slug)

  const request = createProjectRequestSchema.parse({ name, key, description })

  const { project: created } = await demo
    .get(ProjectsService)
    .create(context, person.id, request)

  const project: DemoProject = {
    demo,
    workspaceKey,
    id: created.id,
    key,
    defaultStatus: STATUS.TODO,
    statuses: new Map(),
    labels: new Map(),
    templates: new Map(),
    sprints: new Map(),
    tasks: new Map(),
    contexts: new Map([[by, context]]),
  }

  await loadDemoStatuses(project)

  return project
}

export async function addDemoLabels(
  project: DemoProject,
  who: string,
  specs: readonly DemoLabelSpec[],
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  const labelsService = project.demo.get(LabelsService)

  for (const spec of specs) {
    const request = createLabelRequestSchema.parse(spec)

    const { label } = await labelsService.create(context, id, project.key, request)

    project.labels.set(label.name, label.id)
  }
}

export async function addDemoTemplate(
  project: DemoProject,
  who: string,
  spec: DemoTemplateSpec,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  const request = createTaskTemplateRequestSchema.parse(
    withoutUndefined({
      name: spec.name,
      titlePrefix: spec.titlePrefix,
      description: spec.description,
      priority: spec.priority,
      estimateMinutes: spec.estimateMinutes,
      points: spec.points,
      labelIds: findLabelIds(project, spec.labels),
    }),
  )

  const { template } = await project.demo
    .get(TaskTemplatesService)
    .create(context, id, project.key, request)

  project.templates.set(template.name, template.id)
}

export async function addDemoGuest(
  project: DemoProject,
  who: string,
  guest: string,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  await project.demo.get(ProjectGuestsService).add(context, id, project.key, {
    userId: project.demo.registry.person(guest).id,
  })
}

export async function addDemoSprint(
  project: DemoProject,
  who: string,
  number: number,
  spec: DemoSprintSpec,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  const { clock } = project.demo

  const request = createSprintRequestSchema.parse({
    name: spec.name,
    goal: spec.goal,
    startDate: clock.dateOf(spec.startDay),
    endDate: clock.dateOf(spec.endDay),
  })

  const { sprint } = await project.demo
    .get(SprintsService)
    .create(context, id, project.key, request)

  project.sprints.set(number, sprint.id)
}

export async function startDemoSprint(
  project: DemoProject,
  who: string,
  number: number,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  const sprintId = findSprintId(project, number)

  if (!sprintId) return

  await project.demo.get(SprintsService).start(context, id, project.key, sprintId)
}

export async function completeDemoSprint(
  project: DemoProject,
  who: string,
  number: number,
  moveTo: number | null,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  const sprintId = findSprintId(project, number)

  if (!sprintId) return

  await project.demo
    .get(SprintsService)
    .complete(context, id, project.key, sprintId, {
      moveTo: findSprintId(project, moveTo) ?? null,
    })
}

export async function addDemoTask(
  project: DemoProject,
  who: string,
  title: string,
  fields: DemoTaskFields = {},
): Promise<DemoTaskRef> {
  const { demo } = project

  const context = await findProjectContext(project, who)

  const { id } = demo.registry.person(who)

  const request = createTaskRequestSchema.parse(
    withoutUndefined({
      title,
      description: fields.description,
      assigneeId: findPersonId(demo, fields.assignee),
      dueDate: fields.dueDate,
      estimateMinutes: fields.estimateMinutes,
      priority: fields.priority,
      points: fields.points,
      sprintId: findSprintId(project, fields.sprint),
      parentId: findParentId(project, fields.parent),
      statusId: findStatusId(project, fields.status ?? project.defaultStatus),
      labelIds: findLabelIds(project, fields.labels),
    }),
  )

  const { task } = await demo
    .get(TasksService)
    .create(context, id, project.key, request)

  const ref: DemoTaskRef = { id: task.id, number: task.number }

  project.tasks.set(title, ref)

  return ref
}

export async function addDemoTaskFromTemplate(
  project: DemoProject,
  who: string,
  templateName: string,
  title: string,
  description: string,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  const templateId = takeId(project.templates, templateName, 'template')

  const { task } = await project.demo
    .get(TaskTemplatesService)
    .createTask(context, id, project.key, templateId, { title, description })

  project.tasks.set(`${templateName}: ${title}`, {
    id: task.id,
    number: task.number,
  })
}

export async function changeDemoTask(
  project: DemoProject,
  who: string,
  title: string,
  changes: DemoTaskChanges,
): Promise<void> {
  const { demo } = project

  const context = await findProjectContext(project, who)

  const { id } = demo.registry.person(who)

  const { number } = takeDemoTask(project, title)

  const assigneeId =
    changes.assignee === null ? null : findPersonId(demo, changes.assignee)

  const request = updateTaskRequestSchema.parse(
    withoutUndefined({
      title: changes.title,
      description: changes.description,
      dueDate: changes.dueDate,
      estimateMinutes: changes.estimateMinutes,
      priority: changes.priority,
      points: changes.points,
      assigneeId,
      sprintId: findSprintId(project, changes.sprint),
      statusId: findStatusId(project, changes.status),
      labelIds: findLabelIds(project, changes.labels),
    }),
  )

  await demo.get(TasksService).update(context, id, project.key, number, request)
}

export function moveDemoTask(
  project: DemoProject,
  who: string,
  title: string,
  status: string,
): Promise<void> {
  return changeDemoTask(project, who, title, { status })
}

export async function commentDemoTask(
  project: DemoProject,
  who: string,
  title: string,
  body: string,
): Promise<string> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  const { number } = takeDemoTask(project, title)

  const { comment } = await project.demo
    .get(TaskCommentsService)
    .create(context, id, project.key, number, { body })

  return comment.id
}

export async function editDemoComment(
  project: DemoProject,
  who: string,
  title: string,
  commentId: string,
  body: string,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  const { number } = takeDemoTask(project, title)

  await project.demo
    .get(TaskCommentsService)
    .update(context, id, project.key, number, commentId, { body })
}

export async function logDemoTime(
  project: DemoProject,
  who: string,
  title: string,
  day: number,
  minutes: number,
  note = '',
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  const { number } = takeDemoTask(project, title)

  const request = createTimeEntryRequestSchema.parse({
    date: project.demo.clock.dateOf(day),
    minutes,
    note,
  })

  await project.demo
    .get(TaskTimeEntriesService)
    .create(context, id, project.key, number, request)
}

export async function linkDemoTasks(
  project: DemoProject,
  who: string,
  from: string,
  type: TaskLinkType,
  to: string,
): Promise<void> {
  const context = await findProjectContext(project, who)

  const { id } = project.demo.registry.person(who)

  const source = takeDemoTask(project, from)

  const target = takeDemoTask(project, to)

  await project.demo
    .get(TaskLinkingService)
    .create(context, id, project.key, source.number, {
      type,
      taskKey: `${project.key}${TASK_KEY_SEPARATOR}${target.number}`,
    })
}

export function toDemoDueDate(
  project: DemoProject,
  day: number | undefined,
): string | undefined {
  if (day === undefined) return

  return project.demo.clock.dateOf(day)
}
