import type { INestApplication } from '@nestjs/common'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import { searchResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY, USER_NAME } from '@tests/support/constants'
import {
  commentMatchesOf,
  commentTextOf,
  createComment,
  createScene,
  find,
  search,
  seedTask,
} from '@tests/support/domain/search'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import { createProject } from '@tests/support/integration/tracker'
import type { Team } from '@tests/support/integration/types'

const EMAIL_DOMAIN = '@search-comments-integration.test'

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
  describe('comments', () => {
    test('finds a comment by a word of its body and leads to its task', async () => {
      const { comments, commentKeys } = await find(api, team, team.owner, 'oauth')

      const matchingComment = comments.find(({ task }) => task.key === 'WEB-1')

      expect(commentKeys).toEqual(
        expect.arrayContaining(['WEB-1', 'API-1', 'HID-1']),
      )
      expect(matchingComment).toMatchObject({
        author: { id: team.owner.id, name: USER_NAME },
        task: { number: 1, key: 'WEB-1', title: 'Fix login form validation' },
        project: { key: PROJECT_KEY, name: 'Website' },
        isArchived: false,
      })
      expect(matchingComment && Date.parse(matchingComment.createdAt)).not.toBeNaN()
    })

    test('shows the found word marked in the fragment of the body', async () => {
      const { comments } = await find(api, team, team.owner, 'oauth')

      const matchingComment = comments.find(({ task }) => task.key === 'WEB-1')

      expect(matchingComment && commentMatchesOf(matchingComment)).toEqual(['OAuth'])
      expect(matchingComment && commentTextOf(matchingComment)).toBe(
        'We decided to use OAuth for the login form',
      )
    })

    test('finds by the beginning of a word, needs every word and reads Ukrainian', async () => {
      const prefix = await find(api, team, team.owner, 'toke')

      const both = await find(api, team, team.owner, 'oauth expire')

      const none = await find(api, team, team.owner, 'oauth nonsense')

      const ukrainian = await find(api, team, team.owner, 'КЛЮЧ')

      expect(prefix.commentKeys).toEqual(['API-1'])
      expect(both.commentKeys).toEqual(['API-1'])
      expect(none.commentKeys).toEqual([])
      expect(ukrainian.commentKeys).toEqual(['WEB-4'])
      expect(ukrainian.comments.flatMap(commentMatchesOf)).toEqual(['ключі'])
    })

    test('does not find a comment by a typo', async () => {
      const { commentKeys } = await find(api, team, team.owner, 'oauht')

      expect(commentKeys).toEqual([])
    })

    test('never finds a comment of a task in the trash', async () => {
      const { commentKeys } = await find(api, team, team.owner, 'oauth')

      const trashed = await find(api, team, team.owner, 'trash')

      expect(commentKeys).not.toContain('WEB-6')
      expect(trashed.commentKeys).toEqual([])
    })

    test('puts the comments of an archived project at the end, flagged', async () => {
      const { comments } = await find(api, team, team.owner, 'oauth')

      expect(comments.at(-1)).toMatchObject({
        task: { key: 'OLD-1' },
        isArchived: true,
      })
      expect(comments.filter(({ isArchived }) => isArchived)).toHaveLength(1)
    })

    test('shows a guest only the comments of the projects they are added to', async () => {
      const guest = await addMember(team, WORKSPACE_ROLE.GUEST)

      const before = await find(api, team, guest, 'oauth')

      await api
        .as(team.owner)
        .post(API_ROUTES.workspace(team.slug).project('API').guests(), {
          userId: guest.id,
        })

      const after = await find(api, team, guest, 'oauth')

      expect(before.comments).toEqual([])
      expect(after.commentKeys).toEqual(['API-1'])
    })

    test('lets a member find the comments of every project', async () => {
      const member = await addMember(team, WORKSPACE_ROLE.MEMBER)

      const { commentKeys } = await find(api, team, member, 'oauth')

      expect(commentKeys).toEqual(
        expect.arrayContaining(['WEB-1', 'API-1', 'HID-1']),
      )
    })

    test('does not find the comments of another workspace', async () => {
      const other = await createTeam('Elsewhere')

      await createProject(api, other, PROJECT_KEY, { name: 'Website' })

      const task = await seedTask(api, other, PROJECT_KEY, 'Another task')

      await createComment(
        api,
        other,
        PROJECT_KEY,
        task.number,
        'Zebra plan of the other team',
      )

      const own = await find(api, other, other.owner, 'zebra')

      const foreign = await find(api, team, team.owner, 'zebra')

      expect(own.commentKeys).toEqual(['WEB-1'])
      expect(foreign.comments).toEqual([])
    })

    test('answers a comment without an author when the account of the author is gone', async () => {
      const lonely = await createTeam('Lonely')

      await createProject(api, lonely, PROJECT_KEY, { name: 'Website' })

      const task = await seedTask(api, lonely, PROJECT_KEY, 'Orphan comment')

      await prisma.db.taskComment.create({
        data: {
          taskId: task.id,
          authorId: crypto.randomUUID(),
          body: 'Quokka left the team',
        },
      })

      const { comments } = await find(api, lonely, lonely.owner, 'quokka')

      expect(comments).toHaveLength(1)
      expect(comments[0]?.author).toBeNull()
    })

    test('applies the limit to the comments and orders the newer first', async () => {
      const crowded = await createTeam('Chatty')

      await createProject(api, crowded, 'CHT', { name: 'Chat' })

      const task = await seedTask(api, crowded, 'CHT', 'Many words')

      for (const mood of ['calm', 'busy', 'loud']) {
        await createComment(api, crowded, 'CHT', task.number, `Narwhal note ${mood}`)
      }

      const byDefault = await find(api, crowded, crowded.owner, 'narwhal')

      const limited = await search(
        api,
        crowded,
        crowded.owner,
        'searchTerm=narwhal&limit=2',
      )

      const { comments } = searchResponseSchema.parse(limited.body)

      expect(byDefault.comments).toHaveLength(3)
      expect(comments.map(commentTextOf)).toEqual([
        'Narwhal note loud',
        'Narwhal note busy',
      ])
    })
  })
})
