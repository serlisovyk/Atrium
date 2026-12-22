import type { Relation, Row } from './engine/types'
import { rowsOf, type ModelName } from './schema'

function one(target: ModelName, key: string): Relation {
  return { kind: 'one', target, key }
}

function many(target: ModelName, key: string): Relation {
  return { kind: 'many', target, key }
}

function referrer(target: ModelName, key: string): Relation {
  return { kind: 'referrer', target, key }
}

const RELATIONS: Partial<Record<ModelName, Record<string, Relation>>> = {
  user: {
    avatarFile: one('file', 'avatarFileId'),
  },
  file: {
    avatarOf: referrer('user', 'avatarFileId'),
    workspaceIconOf: referrer('workspace', 'iconFileId'),
    projectIconOf: referrer('project', 'iconFileId'),
    attachment: referrer('taskAttachment', 'fileId'),
  },
  accessToken: {
    user: one('user', 'userId'),
  },
  workspace: {
    memberships: many('membership', 'workspaceId'),
    iconFile: one('file', 'iconFileId'),
  },
  membership: {
    user: one('user', 'userId'),
    workspace: one('workspace', 'workspaceId'),
    projects: many('projectGuest', 'membershipId'),
  },
  invite: {
    workspace: one('workspace', 'workspaceId'),
    createdBy: one('user', 'createdById'),
  },
  project: {
    workspace: one('workspace', 'workspaceId'),
    tasks: many('task', 'projectId'),
    guests: many('projectGuest', 'projectId'),
    iconFile: one('file', 'iconFileId'),
  },
  projectGuest: {
    project: one('project', 'projectId'),
    membership: one('membership', 'membershipId'),
  },
  task: {
    project: one('project', 'projectId'),
    status: one('status', 'statusId'),
    sprint: one('sprint', 'sprintId'),
    parent: one('task', 'parentId'),
    labels: many('taskLabel', 'taskId'),
    attachments: many('taskAttachment', 'taskId'),
  },
  taskAttachment: {
    task: one('task', 'taskId'),
    file: one('file', 'fileId'),
  },
  taskLink: {
    from: one('task', 'fromTaskId'),
    to: one('task', 'toTaskId'),
  },
  taskTemplate: {
    labels: many('taskTemplateLabel', 'templateId'),
  },
  timeEntry: {
    task: one('task', 'taskId'),
  },
  taskTimer: {
    task: one('task', 'taskId'),
  },
  savedItem: {
    task: one('task', 'taskId'),
    project: one('project', 'projectId'),
  },
  taskWatcher: {
    task: one('task', 'taskId'),
  },
  notification: {
    actor: one('user', 'actorId'),
    workspace: one('workspace', 'workspaceId'),
    project: one('project', 'projectId'),
    task: one('task', 'taskId'),
  },
}

export function findRelation(model: ModelName, name: string) {
  return RELATIONS[model]?.[name]
}

export function requireRelation(model: ModelName, name: string) {
  const relation = findRelation(model, name)

  if (!relation) {
    throw new Error(
      `The fake has no relation ${name} on ${model}: add it to relations.ts`,
    )
  }

  return relation
}

export function readRelation(relation: Relation, row: Row): Row | Row[] | null {
  const targets = rowsOf(relation.target)

  if (relation.kind === 'many') {
    return targets.filter((target) => target[relation.key] === row.id)
  }

  if (relation.kind === 'referrer') {
    return targets.find((target) => target[relation.key] === row.id) ?? null
  }

  return targets.find((target) => target.id === row[relation.key]) ?? null
}
