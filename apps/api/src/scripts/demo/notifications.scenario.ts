import {
  createTaskRequestSchema,
  formatMention,
  NOTIFICATION_TYPE,
  updateTaskRequestSchema,
} from '@atrium/shared'
import {
  NotificationsQueueService,
  NotificationsService,
} from '@modules/notifications'
import { ProjectAccessService } from '@modules/tracker/projects/access'
import { StatusesService } from '@modules/tracker/statuses'
import { TasksService } from '@modules/tracker/tasks'
import { TaskCommentsService } from '@modules/tracker/tasks/comments'
import { findDemoContext } from './demo-workspaces.utils'
import {
  NOTIFICATIONS_DAY,
  NOTIFICATIONS_HOUR,
  NOTIFICATIONS_PROJECT_KEY as KEY,
  NOTIFICATIONS_TASK as STORY,
  NOTIFICATIONS_WORKSPACE,
} from './notifications.constants'
import type { DemoContext, DemoPerson, DemoScenario } from './demo.types'

async function startFresh(demo: DemoContext): Promise<void> {
  await demo.get(NotificationsQueueService).whenIdle()

  const workspaceIds = demo.registry.listWorkspaces().map(({ id }) => id)

  await demo.get(NotificationsService).deleteOfWorkspaces(workspaceIds)
}

async function findContext(demo: DemoContext, person: DemoPerson) {
  const { slug } = demo.registry.workspace(NOTIFICATIONS_WORKSPACE)

  return findDemoContext(demo, person, slug)
}

async function findStatusId(
  demo: DemoContext,
  person: DemoPerson,
  name: string,
): Promise<string> {
  const context = await findContext(demo, person)

  const project = await demo
    .get(ProjectAccessService)
    .findVisible(context, person.id, KEY)

  const statuses = await demo.get(StatusesService).findAll(project.id)

  const status = statuses.find((candidate) => candidate.name === name)

  if (!status) throw new Error(`The demo status "${name}" does not exist`)

  return status.id
}

async function readAssignment(demo: DemoContext, person: DemoPerson): Promise<void> {
  const notificationsService = demo.get(NotificationsService)

  const { items } = await notificationsService.list(person.id, {})

  const assigned = items.find(({ type }) => type === NOTIFICATION_TYPE.TASK_ASSIGNED)

  if (assigned) await notificationsService.markRead(person.id, assigned.id)
}

async function runNotifications(demo: DemoContext): Promise<void> {
  const { registry, clock } = demo

  const assignee = registry.person(STORY.ASSIGNEE)

  const author = registry.person(STORY.AUTHOR)

  const commenter = registry.person(STORY.COMMENTER)

  const mover = registry.person(STORY.MOVER)

  await startFresh(demo)

  await clock.at(NOTIFICATIONS_DAY, NOTIFICATIONS_HOUR)

  const authorContext = await findContext(demo, author)

  const tasksService = demo.get(TasksService)

  const { task } = await tasksService.create(
    authorContext,
    author.id,
    KEY,
    createTaskRequestSchema.parse({ title: STORY.TITLE, assigneeId: assignee.id }),
  )

  const commentsService = demo.get(TaskCommentsService)

  const commenterContext = await findContext(demo, commenter)

  for (const body of STORY.COMMENTS) {
    await commentsService.create(commenterContext, commenter.id, KEY, task.number, {
      body,
    })
  }

  const [before, after] = STORY.MENTION_COMMENT

  await commentsService.create(commenterContext, commenter.id, KEY, task.number, {
    body: `${before}${formatMention(assignee.id, assignee.name)}${after}`,
  })

  const statusId = await findStatusId(demo, mover, STORY.STATUS)

  await tasksService.update(
    await findContext(demo, mover),
    mover.id,
    KEY,
    task.number,
    updateTaskRequestSchema.parse({ statusId }),
  )

  await demo.get(NotificationsQueueService).whenIdle()

  await readAssignment(demo, assignee)
}

export const notificationsScenario: DemoScenario = {
  name: 'notifications',
  run: runNotifications,
}
