import type { INestApplication } from '@nestjs/common'
import type { CallToolResult } from '@modelcontextprotocol/client'
import { z } from 'zod'
import {
  boardResponseSchema,
  taskDetailResponseSchema,
  taskSchema,
  tasksResponseSchema,
  taskWithWatchSchema,
  type AccessTokenScope,
} from '@atrium/shared'
import { PROJECT_KEY, TEAM_SLUG } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { createToolCaller, textOf } from '@tests/support/http/mcp-client'
import { addProject, addStatus } from '@tests/support/seed/projects'
import { seedTeam } from '@tests/support/seed/workspaces'

export const TASK_TOOL_SCOPES: AccessTokenScope[] = ['tasks:read', 'tasks:write']

export function createTaskToolCaller(app: INestApplication, api: ApiClient) {
  return createToolCaller(app, api, TASK_TOOL_SCOPES)
}

const listedTaskSchema = taskWithWatchSchema.omit({ description: true }).strict()

const cardSchema = taskSchema.omit({ description: true }).strict()

const listAnswerSchema = tasksResponseSchema.extend({
  tasks: z.array(listedTaskSchema),
})

const boardAnswerSchema = boardResponseSchema.extend({
  tasks: z.array(cardSchema),
  hiddenTaskCounts: z.record(z.string(), z.number()),
})

const taskAnswerSchema = taskDetailResponseSchema
  .extend({ subtasks: z.array(cardSchema) })
  .strict()

export function listAnswerOf(result: CallToolResult) {
  return listAnswerSchema.parse(JSON.parse(textOf(result)))
}

export function boardAnswerOf(result: CallToolResult) {
  return boardAnswerSchema.parse(JSON.parse(textOf(result)))
}

export function taskAnswerOf(result: CallToolResult) {
  return taskAnswerSchema.parse(JSON.parse(textOf(result)))
}

export function taskToolInput(number: number) {
  return { slug: TEAM_SLUG, task: `${PROJECT_KEY}-${number}` }
}

export function seedNamedBoard() {
  const { teamId, users } = seedTeam()

  const project = addProject(teamId, PROJECT_KEY, { name: 'Website' })

  const todo = addStatus(project.id, 'a', { name: 'To do', category: 'unstarted' })
  const review = addStatus(project.id, 'b', { name: 'In Review' })
  const done = addStatus(project.id, 'c', { name: 'Done', category: 'done' })

  return { teamId, users, project, todo, review, done }
}
