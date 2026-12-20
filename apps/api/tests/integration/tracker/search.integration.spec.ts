import type { INestApplication } from '@nestjs/common'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, describe, expect, test } from 'vitest'
import {
  projectResponseSchema,
  searchResponseSchema,
  taskResponseSchema,
  WORKSPACE_ROLE,
  type SearchComment,
  type SearchTask,
} from '@atrium/shared'
import type { PrismaService } from '@common/prisma'
import { createIntegrationApp } from '@tests/support/app/create-integration-app'
import { PROJECT_KEY, USER_NAME } from '@tests/support/constants'
import { createIntegrationHelpers } from '@tests/support/integration/helpers'
import type { Session, Team } from '@tests/support/integration/types'
import { WORKSPACES_PATH } from '@tests/support/paths/auth'

const EMAIL_DOMAIN = '@search-integration.test'

let app: INestApplication
let prisma: PrismaService
let server: App

const { createTeam, addMember, deleteTestData } = createIntegrationHelpers(
  () => server,
  () => prisma,
  EMAIL_DOMAIN,
)

function workspacePath(team: Pick<Team, 'slug'>, suffix: string) {
  return `${WORKSPACES_PATH}/${team.slug}${suffix}`
}

function callAs(
  method: 'get' | 'post' | 'delete',
  { token }: Session,
  path: string,
  body?: object,
) {
  const call = request(server)[method](path).set('Authorization', `Bearer ${token}`)

  return body ? call.send(body) : call
}

async function createProject(team: Team, key: string, name: string) {
  const response = await callAs(
    'post',
    team.owner,
    workspacePath(team, '/projects'),
    {
      name,
      key,
    },
  )

  return projectResponseSchema.parse(response.body).project
}

async function createTask(team: Team, key: string, title: string, description = '') {
  const response = await callAs(
    'post',
    team.owner,
    workspacePath(team, `/projects/${key}/tasks`),
    { title, description },
  )

  return taskResponseSchema.parse(response.body).task
}

async function createComment(team: Team, key: string, number: number, body: string) {
  await callAs(
    'post',
    team.owner,
    workspacePath(team, `/projects/${key}/tasks/${number}/comments`),
    { body },
  )
}

function search(team: Pick<Team, 'slug'>, session: Session, query: string) {
  return callAs('get', session, workspacePath(team, `/search?${query}`))
}

async function find(team: Pick<Team, 'slug'>, session: Session, text: string) {
  const response = await search(
    team,
    session,
    `searchTerm=${encodeURIComponent(text)}`,
  )

  const { tasks, projects, comments } = searchResponseSchema.parse(response.body)

  return {
    tasks,
    projects,
    comments,
    keys: tasks.map(({ key }) => key),
    commentKeys: comments.map(({ task }) => task.key),
  }
}

function textOf({ fragment }: SearchTask) {
  return fragment.map(({ text }) => text).join('')
}

function matchesOf({ fragment }: SearchTask) {
  return fragment.filter(({ isMatch }) => isMatch).map(({ text }) => text)
}

function commentTextOf({ fragment }: SearchComment) {
  return fragment.map(({ text }) => text).join('')
}

function commentMatchesOf({ fragment }: SearchComment) {
  return fragment.filter(({ isMatch }) => isMatch).map(({ text }) => text)
}

async function createScene() {
  const team = await createTeam('Team')

  await createProject(team, PROJECT_KEY, 'Website')
  await createProject(team, 'API', 'Backend')
  await createProject(team, 'OLD', 'Legacy')
  await createProject(team, 'HID', 'Hidden')

  await createTask(
    team,
    PROJECT_KEY,
    'Fix login form validation',
    'The login screen rejects valid emails',
  )
  await createTask(
    team,
    PROJECT_KEY,
    'Redesign the header',
    'Use the new logo and the authentication banner',
  )
  await createTask(team, PROJECT_KEY, 'Authentication timeout')
  await createTask(
    team,
    PROJECT_KEY,
    'Оновити форму логіну',
    'Додати перевірку пароля',
  )
  await createTask(team, PROJECT_KEY, 'Нова сторінка', 'Показати логін у заголовку')
  await createTask(team, 'API', 'Login endpoint')
  await createTask(team, 'API', 'Web 2 migration')
  await createTask(team, 'HID', 'Login secret')
  await createTask(team, 'OLD', 'Login legacy page')

  const trashed = await createTask(team, PROJECT_KEY, 'Login trashed task')

  await createComment(
    team,
    PROJECT_KEY,
    1,
    'We decided to use OAuth for the login form',
  )
  await createComment(
    team,
    PROJECT_KEY,
    4,
    'Домовились зробити вхід через ключі доступу',
  )
  await createComment(team, 'API', 1, 'OAuth tokens expire in an hour')
  await createComment(team, 'HID', 1, 'The OAuth secret lives in the vault')
  await createComment(team, 'OLD', 1, 'The legacy page used OAuth too')
  await createComment(
    team,
    PROJECT_KEY,
    trashed.number,
    'OAuth of a task in the trash',
  )

  await callAs(
    'delete',
    team.owner,
    workspacePath(team, `/projects/WEB/tasks/${trashed.number}`),
  )
  await callAs('post', team.owner, workspacePath(team, '/projects/OLD/archive'))

  return team
}

let team: Team

beforeAll(async () => {
  ;({ app, prisma, server } = await createIntegrationApp())

  team = await createScene()
})

afterAll(async () => {
  await deleteTestData()
  await app.close()
})

describe('the search on PostgreSQL', () => {
  test('finds a task by a word of its title and of its description', async () => {
    const { tasks, keys } = await find(team, team.owner, 'login')

    expect(keys).toEqual(expect.arrayContaining(['WEB-1', 'API-1']))
    expect(await find(team, team.owner, 'screen').then(({ keys }) => keys)).toEqual([
      'WEB-1',
    ])
    expect(tasks.find(({ key }) => key === 'WEB-1')).toMatchObject({
      number: 1,
      title: 'Fix login form validation',
      status: { category: 'backlog' },
      project: { key: PROJECT_KEY, name: 'Website' },
      isArchived: false,
    })
  })

  test('shows the found word of the title or of the description marked', async () => {
    const { tasks } = await find(team, team.owner, 'authentication')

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
    expect(await find(team, team.owner, 'valid').then(({ keys }) => keys)).toEqual([
      'WEB-1',
    ])
    expect(
      await find(team, team.owner, 'form valid').then(({ keys }) => keys),
    ).toEqual(['WEB-1'])
    expect(
      await find(team, team.owner, 'form nonsense').then(({ keys }) => keys),
    ).toEqual([])
  })

  test('finds a task by its key first, in any letter case', async () => {
    const upper = await find(team, team.owner, 'WEB-2')

    const lower = await find(team, team.owner, 'web-2')

    expect(upper.keys[0]).toBe('WEB-2')
    expect(lower.keys[0]).toBe('WEB-2')
    expect(upper.keys).toContain('API-2')
    expect(await find(team, team.owner, 'WEB-99').then(({ keys }) => keys)).toEqual(
      [],
    )
  })

  test('finds a task by its title despite a typo', async () => {
    const { keys } = await find(team, team.owner, 'authentcation')

    expect(keys).toEqual(['WEB-3'])
  })

  test('finds a task by a typo in one word of a longer title', async () => {
    const { keys } = await find(team, team.owner, 'validaton')

    expect(keys).toEqual(['WEB-1'])
  })

  test('finds Ukrainian words by their beginning, whatever the letter case', async () => {
    const lower = await find(team, team.owner, 'логін')

    const upper = await find(team, team.owner, 'ЛОГІН')

    expect(lower.keys.toSorted()).toEqual(['WEB-4', 'WEB-5'])
    expect(upper.keys.toSorted()).toEqual(['WEB-4', 'WEB-5'])
    expect(lower.tasks.flatMap(matchesOf).toSorted()).toEqual(
      ['логіну', 'логін'].toSorted(),
    )
  })

  test('finds projects by a part of the name and by the key', async () => {
    const byName = await find(team, team.owner, 'ebsi')

    const byKey = await find(team, team.owner, 'api')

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
    const { tasks, projects } = await find(team, team.owner, 'login')

    const archivedProjects = await find(team, team.owner, 'leg')

    const last = tasks.at(-1)

    expect(last).toMatchObject({ key: 'OLD-1', isArchived: true })
    expect(tasks.filter(({ isArchived }) => isArchived)).toHaveLength(1)
    expect(projects.map(({ key }) => key)).not.toContain('OLD')
    expect(archivedProjects.projects).toEqual([
      expect.objectContaining({ key: 'OLD', isArchived: true }),
    ])

    const both = await find(team, team.owner, 'ac')

    expect(both.projects.at(-1)?.key).toBe('OLD')
  })

  test('never shows a task from the trash', async () => {
    const { keys } = await find(team, team.owner, 'trashed')

    expect(keys).toEqual([])
    expect(
      await find(team, team.owner, 'login').then(({ keys }) => keys),
    ).not.toContain('WEB-6')
  })

  test('shows a guest only the projects they are added to', async () => {
    const guest = await addMember(team, WORKSPACE_ROLE.GUEST)

    const before = await find(team, guest, 'login')

    await callAs('post', team.owner, workspacePath(team, '/projects/API/guests'), {
      userId: guest.id,
    })

    const after = await find(team, guest, 'login')

    const projects = await find(team, guest, 'ac')

    expect(before).toMatchObject({ keys: [], projects: [] })
    expect(after.keys).toEqual(['API-1'])
    expect(projects.projects.map(({ key }) => key)).toEqual(['API'])
    expect(await find(team, guest, 'web-1').then(({ keys }) => keys)).not.toContain(
      'WEB-1',
    )
  })

  test('lets a member see every project', async () => {
    const member = await addMember(team, WORKSPACE_ROLE.MEMBER)

    const { keys } = await find(team, member, 'login')

    expect(keys).toEqual(expect.arrayContaining(['WEB-1', 'API-1', 'HID-1']))
  })

  test('answers 404 for another workspace and for one the caller is not in', async () => {
    const other = await createTeam('Other')

    await createProject(other, PROJECT_KEY, 'Website')
    await createTask(other, PROJECT_KEY, 'Login of the other team')

    const foreign = await search(team, other.owner, 'searchTerm=login')

    const unknown = await search(
      { slug: 'no-such-workspace' },
      team.owner,
      'searchTerm=login',
    )

    const own = await find(other, other.owner, 'login')

    expect(foreign.status).toBe(404)
    expect(unknown.status).toBe(404)
    expect(foreign.body).toEqual(unknown.body)
    expect(own.keys).toEqual(['WEB-1'])
    expect(
      await find(team, team.owner, 'other team').then(({ keys }) => keys),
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
      bad.map(async (query) => (await search(team, team.owner, query)).status),
    )

    expect(statuses).toEqual(bad.map(() => 400))
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).get(
      workspacePath(team, '/search?q=login'),
    )

    expect(response.status).toBe(401)
  })

  test('applies the limit to each group and defaults it to 10', async () => {
    const crowded = await createTeam('Crowded')

    await createProject(crowded, 'BUL', 'Bulk one')
    await createProject(crowded, 'BLK', 'Bulk two')
    await createProject(crowded, 'BLC', 'Bulk three')

    for (let index = 1; index <= 12; index += 1) {
      await createTask(crowded, 'BUL', `Bulk item ${index}`)
    }

    const byDefault = await find(crowded, crowded.owner, 'bulk')

    const limited = await search(crowded, crowded.owner, 'searchTerm=bulk&limit=2')

    const { tasks, projects } = searchResponseSchema.parse(limited.body)

    expect(byDefault.tasks).toHaveLength(10)
    expect(byDefault.projects).toHaveLength(3)
    expect(tasks).toHaveLength(2)
    expect(projects).toHaveLength(2)
  })

  test('treats a hostile text as text and the wildcards of LIKE as letters', async () => {
    const injection = await find(team, team.owner, `'; DROP TABLE tasks; --`)

    const wildcards = await find(team, team.owner, '%%')

    const underscores = await find(team, team.owner, '__')

    const noWords = await find(team, team.owner, '--')

    expect(injection.keys).toEqual([])
    expect(wildcards).toMatchObject({ keys: [], projects: [] })
    expect(underscores).toMatchObject({ keys: [], projects: [] })
    expect(noWords).toMatchObject({ keys: [], projects: [] })
    expect(await prisma.db.task.count()).toBeGreaterThan(0)
  })

  describe('comments', () => {
    test('finds a comment by a word of its body and leads to its task', async () => {
      const { comments, commentKeys } = await find(team, team.owner, 'oauth')

      const found = comments.find(({ task }) => task.key === 'WEB-1')

      expect(commentKeys).toEqual(
        expect.arrayContaining(['WEB-1', 'API-1', 'HID-1']),
      )
      expect(found).toMatchObject({
        author: { id: team.owner.id, name: USER_NAME },
        task: { number: 1, key: 'WEB-1', title: 'Fix login form validation' },
        project: { key: PROJECT_KEY, name: 'Website' },
        isArchived: false,
      })
      expect(found && Date.parse(found.createdAt)).not.toBeNaN()
    })

    test('shows the found word marked in the fragment of the body', async () => {
      const { comments } = await find(team, team.owner, 'oauth')

      const found = comments.find(({ task }) => task.key === 'WEB-1')

      expect(found && commentMatchesOf(found)).toEqual(['OAuth'])
      expect(found && commentTextOf(found)).toBe(
        'We decided to use OAuth for the login form',
      )
    })

    test('finds by the beginning of a word, needs every word and reads Ukrainian', async () => {
      const prefix = await find(team, team.owner, 'toke')

      const both = await find(team, team.owner, 'oauth expire')

      const none = await find(team, team.owner, 'oauth nonsense')

      const ukrainian = await find(team, team.owner, 'КЛЮЧ')

      expect(prefix.commentKeys).toEqual(['API-1'])
      expect(both.commentKeys).toEqual(['API-1'])
      expect(none.commentKeys).toEqual([])
      expect(ukrainian.commentKeys).toEqual(['WEB-4'])
      expect(ukrainian.comments.flatMap(commentMatchesOf)).toEqual(['ключі'])
    })

    test('does not find a comment by a typo', async () => {
      const { commentKeys } = await find(team, team.owner, 'oauht')

      expect(commentKeys).toEqual([])
    })

    test('never finds a comment of a task in the trash', async () => {
      const { commentKeys } = await find(team, team.owner, 'oauth')

      const trashed = await find(team, team.owner, 'trash')

      expect(commentKeys).not.toContain('WEB-6')
      expect(trashed.commentKeys).toEqual([])
    })

    test('puts the comments of an archived project at the end, flagged', async () => {
      const { comments } = await find(team, team.owner, 'oauth')

      expect(comments.at(-1)).toMatchObject({
        task: { key: 'OLD-1' },
        isArchived: true,
      })
      expect(comments.filter(({ isArchived }) => isArchived)).toHaveLength(1)
    })

    test('shows a guest only the comments of the projects they are added to', async () => {
      const guest = await addMember(team, WORKSPACE_ROLE.GUEST)

      const before = await find(team, guest, 'oauth')

      await callAs('post', team.owner, workspacePath(team, '/projects/API/guests'), {
        userId: guest.id,
      })

      const after = await find(team, guest, 'oauth')

      expect(before.comments).toEqual([])
      expect(after.commentKeys).toEqual(['API-1'])
    })

    test('lets a member find the comments of every project', async () => {
      const member = await addMember(team, WORKSPACE_ROLE.MEMBER)

      const { commentKeys } = await find(team, member, 'oauth')

      expect(commentKeys).toEqual(
        expect.arrayContaining(['WEB-1', 'API-1', 'HID-1']),
      )
    })

    test('does not find the comments of another workspace', async () => {
      const other = await createTeam('Elsewhere')

      await createProject(other, PROJECT_KEY, 'Website')

      const task = await createTask(other, PROJECT_KEY, 'Another task')

      await createComment(
        other,
        PROJECT_KEY,
        task.number,
        'Zebra plan of the other team',
      )

      const own = await find(other, other.owner, 'zebra')

      const foreign = await find(team, team.owner, 'zebra')

      expect(own.commentKeys).toEqual(['WEB-1'])
      expect(foreign.comments).toEqual([])
    })

    test('answers a comment without an author when the account of the author is gone', async () => {
      const lonely = await createTeam('Lonely')

      await createProject(lonely, PROJECT_KEY, 'Website')

      const task = await createTask(lonely, PROJECT_KEY, 'Orphan comment')

      await prisma.db.taskComment.create({
        data: {
          taskId: task.id,
          authorId: crypto.randomUUID(),
          body: 'Quokka left the team',
        },
      })

      const { comments } = await find(lonely, lonely.owner, 'quokka')

      expect(comments).toHaveLength(1)
      expect(comments[0]?.author).toBeNull()
    })

    test('applies the limit to the comments and orders the newer first', async () => {
      const crowded = await createTeam('Chatty')

      await createProject(crowded, 'CHT', 'Chat')

      const task = await createTask(crowded, 'CHT', 'Many words')

      for (const mood of ['calm', 'busy', 'loud']) {
        await createComment(crowded, 'CHT', task.number, `Narwhal note ${mood}`)
      }

      const byDefault = await find(crowded, crowded.owner, 'narwhal')

      const limited = await search(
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
