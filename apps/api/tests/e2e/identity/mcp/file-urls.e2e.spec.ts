import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { ACCESS_TOKEN_SCOPE, AUDIT_EVENT_TYPE, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { storeInvite } from '@tests/support/domain/invite-link'
import { db, resetFakePrisma } from '@tests/support/fake-prisma'
import { serveAuditLog } from '@tests/support/fakes/audit-log'
import type { ApiClient } from '@tests/support/http/api-client'
import { createToolCaller, textOf } from '@tests/support/http/mcp-client'
import {
  giveAvatar,
  giveProjectIcon,
  giveWorkspaceIcon,
} from '@tests/support/seed/files'
import { addProjectGuest } from '@tests/support/seed/projects'
import { seedCommentedTask } from '@tests/support/seed/tasks'
import { addUser } from '@tests/support/seed/users'
import { join } from '@tests/support/seed/workspaces'

const { OWNER, MEMBER, GUEST } = WORKSPACE_ROLE

const TEAM = { slug: TEAM_SLUG }

let app: INestApplication
let api: ApiClient
let callTool: ReturnType<typeof createToolCaller>
let seeded: ReturnType<typeof seedCommentedTask>

beforeAll(async () => {
  ;({ app, api } = await createTestApp())

  callTool = createToolCaller(app, api, Object.values(ACCESS_TOKEN_SCOPE))
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  serveAuditLog()
  seeded = seedCommentedTask()

  const { teamId, users, project } = seeded
  const newcomer = addUser('Nina')

  join(newcomer.id, teamId, GUEST)

  for (const { id } of [...Object.values(users), newcomer]) giveAvatar(id)

  addProjectGuest(project, users[GUEST].id)
  giveWorkspaceIcon(teamId)
  giveProjectIcon(project)
  storeInvite(teamId, { createdById: users[OWNER].id })
  db.auditEvents.push({
    id: crypto.randomUUID(),
    type: AUDIT_EVENT_TYPE.MEMBER_ROLE_CHANGED,
    actorId: users[OWNER].id,
    targetId: users[MEMBER].id,
    workspaceId: teamId,
    reason: null,
    details: { from: GUEST, to: MEMBER },
    createdAt: new Date(),
  })
})

const project = () => ({ ...TEAM, key: seeded.project.key })

describe('MCP tool results', () => {
  test.each([
    ['get-my-account', () => ({})],
    ['update-my-settings', () => ({ theme: 'dark' })],
    ['list-members', () => TEAM],
    [
      'change-member-role',
      () => ({ ...TEAM, email: seeded.users[MEMBER].email, role: 'admin' }),
    ],
    ['list-invites', () => TEAM],
    ['create-invite', () => ({ ...TEAM, role: MEMBER })],
    ['list-project-guests', project],
    ['add-project-guest', () => ({ ...project(), email: 'nina@example.com' })],
    ['get-workspace-audit', () => TEAM],
    ['list-my-workspaces', () => ({})],
    ['get-workspace', () => TEAM],
    ['update-workspace', () => ({ ...TEAM, changes: { name: 'New' } })],
    ['list-projects', () => TEAM],
    ['get-project', project],
    ['update-project', () => ({ ...project(), name: 'New' })],
    ['archive-project', project],
  ])('%s carries no link of a picture', async (name, input) => {
    const result = await callTool(seeded.users[OWNER].id, name, input())

    expect(result.isError).toBeUndefined()
    expect(textOf(result)).not.toContain('avatarUrl')
    expect(textOf(result)).not.toContain('iconUrl')
    expect(textOf(result)).not.toContain('storage.test')
  })
})
