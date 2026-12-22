import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  FILE_STATUS,
  projectResponseSchema,
  projectsResponseSchema,
  searchResponseSchema,
  workspaceResponseSchema,
  workspacesResponseSchema,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { startQueryCounter } from '@tests/support/integration/query-count'
import { resetRedisRateLimits } from '@tests/support/integration/rate-limits'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@icon-lists-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const uploaderIds: string[] = []

const { createTeam, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

beforeAll(async () => {
  const integration = await createIntegrationApp()

  app = integration.app
  prisma = integration.prisma
  api = integration.api
  await resetRedisRateLimits()
})

afterAll(async () => {
  await prisma.db.file.deleteMany({
    where: { uploadedById: { in: uploaderIds } },
  })
  await deleteTestData()
  await app.close()
})

async function createProject(team: Team, key: string) {
  const response = await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).projects, { name: `Site ${key}`, key })

  return projectResponseSchema.parse(response.body).project
}

async function addIconFile(team: Team, purpose: 'workspace_icon' | 'project_icon') {
  const { id } = await prisma.db.file.create({
    data: {
      uploadedById: team.owner.id,
      workspaceId: team.id,
      purpose,
      key: `workspaces/${team.id}/${randomUUID()}`,
      name: 'icon.webp',
      mime: 'image/webp',
      size: 1,
      status: FILE_STATUS.READY,
    },
  })

  uploaderIds.push(team.owner.id)

  return id
}

describe('the lists with icons', () => {
  test('adds no query per project to the project list and the search', async () => {
    const team = await createTeam()
    const owner = api.as(team.owner)
    const routes = API_ROUTES.workspace(team.slug)
    const counter = await startQueryCounter()

    async function add(key: string) {
      const project = await createProject(team, key)

      await prisma.db.project.update({
        where: { id: project.id },
        data: { iconFileId: await addIconFile(team, 'project_icon') },
      })
    }

    async function measure() {
      counter.reset()

      const list = await owner.get(routes.projects)

      const listQueries = counter.count()

      counter.reset()

      const searched = await owner.get(`${routes.search}?searchTerm=Site`)

      const searchQueries = counter.count()

      const { projects } = projectsResponseSchema.parse(list.body)

      const search = searchResponseSchema.parse(searched.body)

      return {
        listQueries,
        searchQueries,
        listed: projects.filter(({ iconUrl }) => iconUrl).length,
        searched: search.projects.filter(({ iconUrl }) => iconUrl).length,
      }
    }

    try {
      await add('AA')

      const one = await measure()

      for (const key of ['BB', 'CC', 'DD', 'EE']) await add(key)

      const five = await measure()

      expect(five).toEqual({ ...one, listed: 5, searched: 5 })
    } finally {
      counter.stop()
    }
  })

  test('adds no query per workspace to the workspace list', async () => {
    const team = await createTeam()
    const owner = api.as(team.owner)
    const counter = await startQueryCounter()

    async function give(workspaceId: string) {
      await prisma.db.workspace.update({
        where: { id: workspaceId },
        data: {
          iconFileId: await addIconFile(
            { ...team, id: workspaceId },
            'workspace_icon',
          ),
        },
      })
    }

    async function measure() {
      counter.reset()

      const response = await owner.get(API_ROUTES.workspaces)

      const queries = counter.count()

      const { workspaces } = workspacesResponseSchema.parse(response.body)

      return { queries, iconed: workspaces.filter(({ iconUrl }) => iconUrl).length }
    }

    try {
      await give(team.id)

      const one = await measure()

      for (let index = 0; index < 4; index += 1) {
        const response = await owner.post(API_ROUTES.workspaces, { name: 'Team' })

        await give(workspaceResponseSchema.parse(response.body).workspace.id)
      }

      const five = await measure()

      expect(five).toEqual({ queries: one.queries, iconed: 5 })
    } finally {
      counter.stop()
    }
  })
})
