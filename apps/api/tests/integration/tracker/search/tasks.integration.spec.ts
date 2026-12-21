import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { createScene, find, matchesOf, textOf } from '@tests/support/domain/search'
import type { ApiClient } from '@tests/support/http/api-client'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@search-tasks-integration.test'

let app: INestApplication
let prisma: PrismaService
let api: ApiClient

const { createTeam, deleteTestData } = createIntegrationHelpers(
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
  test('finds a task by a word of its title and of its description', async () => {
    const { tasks, keys } = await find(api, team, team.owner, 'login')

    expect(keys).toEqual(expect.arrayContaining(['WEB-1', 'API-1']))
    expect(
      await find(api, team, team.owner, 'screen').then(({ keys }) => keys),
    ).toEqual(['WEB-1'])
    expect(tasks.find(({ key }) => key === 'WEB-1')).toMatchObject({
      number: 1,
      title: 'Fix login form validation',
      status: { category: 'backlog' },
      project: { key: PROJECT_KEY, name: 'Website' },
      isArchived: false,
    })
  })

  test('shows the found word of the title or of the description marked', async () => {
    const { tasks } = await find(api, team, team.owner, 'authentication')

    const inTitle = tasks.find(({ key }) => key === 'WEB-3')

    const inDescription = tasks.find(({ key }) => key === 'WEB-2')

    expect(inTitle && matchesOf(inTitle)).toEqual(['Authentication'])
    expect(inTitle && textOf(inTitle)).toBe('Authentication timeout')
    expect(inDescription && matchesOf(inDescription)).toEqual(['authentication'])
    expect(inDescription && textOf(inDescription)).toContain(
      'the authentication banner',
    )
  })

  test('finds by the beginning of a word and needs every word', async () => {
    expect(
      await find(api, team, team.owner, 'valid').then(({ keys }) => keys),
    ).toEqual(['WEB-1'])
    expect(
      await find(api, team, team.owner, 'form valid').then(({ keys }) => keys),
    ).toEqual(['WEB-1'])
    expect(
      await find(api, team, team.owner, 'form nonsense').then(({ keys }) => keys),
    ).toEqual([])
  })

  test('finds a task by its key first, in any letter case', async () => {
    const upper = await find(api, team, team.owner, 'WEB-2')

    const lower = await find(api, team, team.owner, 'web-2')

    expect(upper.keys[0]).toBe('WEB-2')
    expect(lower.keys[0]).toBe('WEB-2')
    expect(upper.keys).toContain('API-2')
    expect(
      await find(api, team, team.owner, 'WEB-99').then(({ keys }) => keys),
    ).toEqual([])
  })

  test('finds a task by its title despite a typo', async () => {
    const { keys } = await find(api, team, team.owner, 'authentcation')

    expect(keys).toEqual(['WEB-3'])
  })

  test('finds a task by a typo in one word of a longer title', async () => {
    const { keys } = await find(api, team, team.owner, 'validaton')

    expect(keys).toEqual(['WEB-1'])
  })

  test('finds Ukrainian words by their beginning, whatever the letter case', async () => {
    const lower = await find(api, team, team.owner, 'логін')

    const upper = await find(api, team, team.owner, 'ЛОГІН')

    expect(lower.keys.toSorted()).toEqual(['WEB-4', 'WEB-5'])
    expect(upper.keys.toSorted()).toEqual(['WEB-4', 'WEB-5'])
    expect(lower.tasks.flatMap(matchesOf).toSorted()).toEqual(
      ['логіну', 'логін'].toSorted(),
    )
  })

  test('finds projects by a part of the name and by the key', async () => {
    const byName = await find(api, team, team.owner, 'ebsi')

    const byKey = await find(api, team, team.owner, 'api')

    expect(byName.projects).toEqual([
      expect.objectContaining({
        key: PROJECT_KEY,
        name: 'Website',
        isArchived: false,
      }),
    ])
    expect(byKey.projects.map(({ key }) => key)).toEqual(['API'])
  })

  test('puts archived projects and their tasks at the end of their group, flagged', async () => {
    const { tasks, projects } = await find(api, team, team.owner, 'login')

    const archivedProjects = await find(api, team, team.owner, 'leg')

    const last = tasks.at(-1)

    expect(last).toMatchObject({ key: 'OLD-1', isArchived: true })
    expect(tasks.filter(({ isArchived }) => isArchived)).toHaveLength(1)
    expect(projects.map(({ key }) => key)).not.toContain('OLD')
    expect(archivedProjects.projects).toEqual([
      expect.objectContaining({ key: 'OLD', isArchived: true }),
    ])

    const both = await find(api, team, team.owner, 'ac')

    expect(both.projects.at(-1)?.key).toBe('OLD')
  })

  test('never shows a task from the trash', async () => {
    const { keys } = await find(api, team, team.owner, 'trashed')

    expect(keys).toEqual([])
    expect(
      await find(api, team, team.owner, 'login').then(({ keys }) => keys),
    ).not.toContain('WEB-6')
  })
})
