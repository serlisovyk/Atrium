import { randomUUID } from 'node:crypto'
import type { INestApplication } from '@nestjs/common'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  PROJECT_MEMBERS_PAGE_SIZE_DEFAULT,
  projectMembersResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY } from '@tests/support/constants'
import { callAs } from '@tests/support/http/call-as'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import {
  addGuest,
  createProject,
  workspacePath,
} from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

const { ADMIN, MEMBER, GUEST } = WORKSPACE_ROLE

const EMAIL_DOMAIN = '@project-members-integration.test'

const OTHER_KEY = 'OPS'

let app: INestApplication
let prisma: PrismaService
let server: App

const { registerUser, createTeam, addMember, deleteTestData } =
  createIntegrationHelpers(
    () => server,
    () => prisma,
    EMAIL_DOMAIN,
  )

function membersPath(team: Pick<Team, 'slug'>, key = PROJECT_KEY, query = '') {
  return workspacePath(team, `/projects/${key}/members${query}`)
}

function nameOf({ id }: Session, name: string) {
  return prisma.db.user.update({ where: { id }, data: { name } })
}

async function namesOf(team: Team, as: Session, query = '', key = PROJECT_KEY) {
  const response = await callAs(server, 'get', as, membersPath(team, key, query))

  return projectMembersResponseSchema
    .parse(response.body)
    .members.map(({ name }) => name)
}

async function addCrowd(team: Team, count: number) {
  const users = Array.from({ length: count }, (_, index) => ({
    id: randomUUID(),
    email: `${randomUUID()}${EMAIL_DOMAIN}`,
    name: `Crowd ${String(index).padStart(2, '0')}`,
    passwordHash: 'hash',
  }))

  await prisma.db.user.createMany({ data: users })
  await prisma.db.membership.createMany({
    data: users.map(({ id }) => ({
      userId: id,
      workspaceId: team.id,
      role: MEMBER,
    })),
  })
}

async function createScene() {
  const team = await createTeam('Team')

  await createProject(server, team)
  await createProject(server, team, OTHER_KEY)

  const scene = {
    team,
    admin: await addMember(team, ADMIN, 'Oksana'),
    bob: await addMember(team, MEMBER, 'Bohdan'),
    guest: await addMember(team, GUEST, 'Hanna Guest'),
    otherGuest: await addMember(team, GUEST, 'Ivan Guest'),
  }

  await addGuest(server, team, scene.guest)
  await addGuest(server, team, scene.otherGuest, OTHER_KEY)

  await nameOf(team.owner, 'Olena')

  return scene
}

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('GET /workspaces/:slug/projects/:key/members, on PostgreSQL', () => {
  test('lists the people of the workspace and the guests of this project, by name', async () => {
    const { team, bob } = await createScene()

    expect(await namesOf(team, bob)).toEqual([
      'Bohdan',
      'Hanna Guest',
      'Oksana',
      'Olena',
    ])
  })

  test('answers with the id, the name, the email and the role, nothing else', async () => {
    const { team, bob } = await createScene()

    const response = await callAs(
      server,
      'get',
      bob,
      membersPath(team, PROJECT_KEY, '?query=bohdan'),
    )

    expect(response.status).toBe(200)
    expect(response.body).toEqual({
      members: [
        {
          userId: bob.id,
          name: 'Bohdan',
          email: expect.stringContaining(EMAIL_DOMAIN) as string,
          role: MEMBER,
        },
      ],
      nextCursor: null,
    })
  })

  test('a guest of the project may call it and sees the same people', async () => {
    const { team, guest } = await createScene()

    expect(await namesOf(team, guest)).toEqual([
      'Bohdan',
      'Hanna Guest',
      'Oksana',
      'Olena',
    ])
  })

  test('lists the guests of the other project there, and not here', async () => {
    const { team, bob } = await createScene()

    expect(await namesOf(team, bob, '', OTHER_KEY)).toEqual([
      'Bohdan',
      'Ivan Guest',
      'Oksana',
      'Olena',
    ])
  })

  test('searches by the name, ignoring the case, and trims the query', async () => {
    const { team, bob } = await createScene()

    expect(await namesOf(team, bob, '?query=%20OK%20')).toEqual(['Oksana'])
    expect(await namesOf(team, bob, '?query=guest')).toEqual(['Hanna Guest'])
    expect(await namesOf(team, bob, '?query=nobody')).toEqual([])
  })

  test('an empty query is no query', async () => {
    const { team, bob } = await createScene()

    expect(await namesOf(team, bob, '?query=')).toHaveLength(4)
  })

  test('reads a percent sign and an underscore as text, not as wildcards', async () => {
    const { team, bob, admin } = await createScene()

    await nameOf(admin, '100%_done')

    expect(await namesOf(team, bob, '?query=%25')).toEqual(['100%_done'])
    expect(await namesOf(team, bob, '?query=_')).toEqual(['100%_done'])
    expect(await namesOf(team, bob, '?query=%25_d')).toEqual(['100%_done'])
    expect(await namesOf(team, bob, '?query=0d')).toEqual([])
  })

  test('returns at most the default page of people', async () => {
    const { team, bob } = await createScene()

    await addCrowd(team, PROJECT_MEMBERS_PAGE_SIZE_DEFAULT)

    const names = await namesOf(team, bob)

    expect(names).toHaveLength(PROJECT_MEMBERS_PAGE_SIZE_DEFAULT)
    expect(names[0]).toBe('Bohdan')
  })

  test('walks the people with a cursor, by name, and ends with a null cursor', async () => {
    const { team, bob } = await createScene()

    const read = async (query: string) => {
      const response = await callAs(
        server,
        'get',
        bob,
        membersPath(team, PROJECT_KEY, query),
      )

      return projectMembersResponseSchema.parse(response.body)
    }

    const first = await read('?pageSize=3')

    expect(first.members.map(({ name }) => name)).toEqual([
      'Bohdan',
      'Hanna Guest',
      'Oksana',
    ])
    expect(first.nextCursor).toBe(first.members[2]?.userId)

    const second = await read(`?pageSize=3&cursor=${first.nextCursor}`)

    expect(second.members.map(({ name }) => name)).toEqual(['Olena'])
    expect(second.nextCursor).toBeNull()
  })

  test('answers no cursor when the last page is full', async () => {
    const { team, bob } = await createScene()

    const response = await callAs(
      server,
      'get',
      bob,
      membersPath(team, PROJECT_KEY, '?pageSize=4'),
    )

    expect(projectMembersResponseSchema.parse(response.body).nextCursor).toBeNull()
  })

  test('keeps the query while it pages', async () => {
    const { team, bob } = await createScene()

    const response = await callAs(
      server,
      'get',
      bob,
      membersPath(team, PROJECT_KEY, '?query=o&pageSize=1'),
    )

    const page = projectMembersResponseSchema.parse(response.body)

    expect(page.members.map(({ name }) => name)).toEqual(['Bohdan'])
    expect(page.nextCursor).toBe(page.members[0]?.userId)
  })

  test('answers an empty page for a cursor that names nobody of the project', async () => {
    const { team, bob } = await createScene()

    const response = await callAs(
      server,
      'get',
      bob,
      membersPath(team, PROJECT_KEY, `?cursor=${randomUUID()}`),
    )

    expect(response.status).toBe(200)
    expect(projectMembersResponseSchema.parse(response.body)).toEqual({
      members: [],
      nextCursor: null,
    })
  })

  test('works for an archived project: it only reads', async () => {
    const { team, bob } = await createScene()

    await callAs(
      server,
      'post',
      team.owner,
      workspacePath(team, '/projects/WEB/archive'),
    )

    expect(await namesOf(team, bob)).toContain('Bohdan')
  })

  describe('refusals', () => {
    test('answers 401 without a token', async () => {
      const { team } = await createScene()

      const response = await callAs(
        server,
        'get',
        { id: '', token: 'x' },
        membersPath(team),
      )

      expect(response.status).toBe(401)
    })

    test('answers 400 for a query longer than 100 characters', async () => {
      const { team, bob } = await createScene()

      const response = await callAs(
        server,
        'get',
        bob,
        membersPath(team, PROJECT_KEY, `?query=${'a'.repeat(101)}`),
      )

      expect(response.status).toBe(400)
    })

    test.each([['?cursor=Bohdan'], ['?pageSize=0'], ['?pageSize=51']])(
      'answers 400 to %s',
      async (query) => {
        const { team, bob } = await createScene()

        const response = await callAs(
          server,
          'get',
          bob,
          membersPath(team, PROJECT_KEY, query),
        )

        expect(response.status).toBe(400)
      },
    )

    test('answers 400 for a malformed key', async () => {
      const { team, bob } = await createScene()

      const response = await callAs(server, 'get', bob, membersPath(team, 'web1'))

      expect(response.status).toBe(400)
    })

    test('answers 404 for a project that does not exist', async () => {
      const { team, bob } = await createScene()

      const response = await callAs(server, 'get', bob, membersPath(team, 'NOPE'))

      expect(response.status).toBe(404)
      expect(errorResponseSchema.safeParse(response.body).success).toBe(true)
    })

    test('answers 404 to a guest of another project, as for a missing one', async () => {
      const { team, otherGuest } = await createScene()

      const response = await callAs(server, 'get', otherGuest, membersPath(team))

      expect(response.status).toBe(404)
    })

    test('answers 404 to a person of another workspace', async () => {
      const { team } = await createScene()

      const stranger = await registerUser()

      const response = await callAs(server, 'get', stranger, membersPath(team))

      expect(response.status).toBe(404)
    })

    test('answers 404 for the key of a project of another workspace', async () => {
      const { team, bob } = await createScene()

      const other = await createTeam('Other')

      await createProject(server, other, 'ZZZ')

      const response = await callAs(server, 'get', bob, membersPath(team, 'ZZZ'))

      expect(response.status).toBe(404)
    })

    test('does not list the people of another workspace', async () => {
      const { team, bob } = await createScene()

      const other = await createTeam('Other')

      await nameOf(other.owner, 'Outsider')

      expect(await namesOf(team, bob, '?query=outsider')).toEqual([])
    })
  })
})
