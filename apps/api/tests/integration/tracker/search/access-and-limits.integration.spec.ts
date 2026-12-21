import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { searchResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createScene, find, search, seedTask } from '@tests/support/domain/search'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@search-access-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => api,
  () => prisma,
  EMAIL_DOMAIN,
)

let team: Team

beforeAll(async () => {
  ;({ app, prisma, api } = await createIntegrationApp())

  team = await createScene(api, createTeam)
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the search on PostgreSQL', () => {
  test('shows a guest only the projects they are added to', async () => {
    const guest = await addMember(team, WORKSPACE_ROLE.GUEST)

    const before = await find(api, team, guest, 'login')

    await api
      .as(team.owner)
      .post(API_ROUTES.workspace(team.slug).project('API').guests(), {
        userId: guest.id,
      })

    const after = await find(api, team, guest, 'login')

    const projects = await find(api, team, guest, 'ac')

    expect(before).toMatchObject({ keys: [], projects: [] })
    expect(after.keys).toEqual(['API-1'])
    expect(projects.projects.map(({ key }) => key)).toEqual(['API'])
    expect(
      await find(api, team, guest, 'web-1').then(({ keys }) => keys),
    ).not.toContain('WEB-1')
  })

  test('lets a member see every project', async () => {
    const member = await addMember(team, WORKSPACE_ROLE.MEMBER)

    const { keys } = await find(api, team, member, 'login')

    expect(keys).toEqual(expect.arrayContaining(['WEB-1', 'API-1', 'HID-1']))
  })

  test('answers 404 for another workspace and for one the caller is not in', async () => {
    const other = await createTeam('Other')

    await createProject(api, other, PROJECT_KEY, { name: 'Website' })
    await seedTask(api, other, PROJECT_KEY, 'Login of the other team')

    const foreign = await search(api, team, other.owner, 'searchTerm=login')

    const unknown = await search(
      api,
      { slug: 'no-such-workspace' },
      team.owner,
      'searchTerm=login',
    )

    const own = await find(api, other, other.owner, 'login')

    expect(foreign.status).toBe(404)
    expect(unknown.status).toBe(404)
    expect(foreign.body).toEqual(unknown.body)
    expect(own.keys).toEqual(['WEB-1'])
    expect(
      await find(api, team, team.owner, 'other team').then(({ keys }) => keys),
    ).toEqual([])
  })

  test('answers 400 for a missing, an empty and a one-character text and a bad limit', async () => {
    const bad = [
      '',
      'q=login',
      'searchTerm=',
      'searchTerm=a',
      'searchTerm=%20a%20',
      `searchTerm=${'a'.repeat(101)}`,
      'searchTerm=login&limit=51',
      'searchTerm=login&limit=0',
      'searchTerm=login&limit=x',
    ]

    const statuses = await Promise.all(
      bad.map(async (query) => (await search(api, team, team.owner, query)).status),
    )

    expect(statuses).toEqual(bad.map(() => 400))
  })

  test('answers 401 without a token', async () => {
    const response = await api.anonymous.get(
      `${API_ROUTES.workspace(team.slug).search}?q=login`,
    )

    expect(response.status).toBe(401)
  })

  test('applies the limit to each group and defaults it to 10', async () => {
    const crowded = await createTeam('Crowded')

    await createProject(api, crowded, 'BUL', { name: 'Bulk one' })
    await createProject(api, crowded, 'BLK', { name: 'Bulk two' })
    await createProject(api, crowded, 'BLC', { name: 'Bulk three' })

    for (let index = 1; index <= 12; index += 1) {
      await seedTask(api, crowded, 'BUL', `Bulk item ${index}`)
    }

    const byDefault = await find(api, crowded, crowded.owner, 'bulk')

    const limited = await search(
      api,
      crowded,
      crowded.owner,
      'searchTerm=bulk&limit=2',
    )

    const { tasks, projects } = searchResponseSchema.parse(limited.body)

    expect(byDefault.tasks).toHaveLength(10)
    expect(byDefault.projects).toHaveLength(3)
    expect(tasks).toHaveLength(2)
    expect(projects).toHaveLength(2)
  })

  test('treats a hostile text as text and the wildcards of LIKE as letters', async () => {
    const injection = await find(api, team, team.owner, `'; DROP TABLE tasks; --`)

    const wildcards = await find(api, team, team.owner, '%%')

    const underscores = await find(api, team, team.owner, '__')

    const noWords = await find(api, team, team.owner, '--')

    expect(injection.keys).toEqual([])
    expect(wildcards).toMatchObject({ keys: [], projects: [] })
    expect(underscores).toMatchObject({ keys: [], projects: [] })
    expect(noWords).toMatchObject({ keys: [], projects: [] })
    expect(await prisma.db.task.count()).toBeGreaterThan(0)
  })
})
