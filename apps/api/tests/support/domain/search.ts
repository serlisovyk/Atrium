import {
  searchResponseSchema,
  type SearchComment,
  type SearchTask,
} from '@atrium/shared'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { createProject, createTask } from '@tests/support/integration/tracker'
import type { Session, Team } from '@tests/support/integration/types'

export async function seedTask(
  api: ApiClient,
  team: Team,
  key: string,
  title: string,
  description = '',
) {
  return createTask(api, team, team.owner, { title, description }, key)
}

export async function createComment(
  api: ApiClient,
  team: Team,
  key: string,
  number: number,
  body: string,
) {
  await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project(key).task(number).comments(), {
      body,
    })
}

export function search(
  api: ApiClient,
  team: Pick<Team, 'slug'>,
  session: Session,
  query: string,
) {
  return api.as(session).get(`${API_ROUTES.workspace(team.slug).search}?${query}`)
}

export async function find(
  api: ApiClient,
  team: Pick<Team, 'slug'>,
  session: Session,
  text: string,
) {
  const response = await search(
    api,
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

export function textOf({ fragment }: SearchTask) {
  return fragment.map(({ text }) => text).join('')
}

export function matchesOf({ fragment }: SearchTask) {
  return fragment.filter(({ isMatch }) => isMatch).map(({ text }) => text)
}

export function commentTextOf({ fragment }: SearchComment) {
  return fragment.map(({ text }) => text).join('')
}

export function commentMatchesOf({ fragment }: SearchComment) {
  return fragment.filter(({ isMatch }) => isMatch).map(({ text }) => text)
}

export async function createScene(
  api: ApiClient,
  createTeam: (name?: string) => Promise<Team>,
) {
  const team = await createTeam('Team')

  await createProject(api, team, PROJECT_KEY, { name: 'Website' })
  await createProject(api, team, 'API', { name: 'Backend' })
  await createProject(api, team, 'OLD', { name: 'Legacy' })
  await createProject(api, team, 'HID', { name: 'Hidden' })

  await seedTask(
    api,
    team,
    PROJECT_KEY,
    'Fix login form validation',
    'The login screen rejects valid emails',
  )
  await seedTask(
    api,
    team,
    PROJECT_KEY,
    'Redesign the header',
    'Use the new logo and the authentication banner',
  )
  await seedTask(api, team, PROJECT_KEY, 'Authentication timeout')
  await seedTask(
    api,
    team,
    PROJECT_KEY,
    'Оновити форму логіну',
    'Додати перевірку пароля',
  )
  await seedTask(
    api,
    team,
    PROJECT_KEY,
    'Нова сторінка',
    'Показати логін у заголовку',
  )
  await seedTask(api, team, 'API', 'Login endpoint')
  await seedTask(api, team, 'API', 'Web 2 migration')
  await seedTask(api, team, 'HID', 'Login secret')
  await seedTask(api, team, 'OLD', 'Login legacy page')

  const trashed = await seedTask(api, team, PROJECT_KEY, 'Login trashed task')

  await createComment(
    api,
    team,
    PROJECT_KEY,
    1,
    'We decided to use OAuth for the login form',
  )
  await createComment(
    api,
    team,
    PROJECT_KEY,
    4,
    'Домовились зробити вхід через ключі доступу',
  )
  await createComment(api, team, 'API', 1, 'OAuth tokens expire in an hour')
  await createComment(api, team, 'HID', 1, 'The OAuth secret lives in the vault')
  await createComment(api, team, 'OLD', 1, 'The legacy page used OAuth too')
  await createComment(
    api,
    team,
    PROJECT_KEY,
    trashed.number,
    'OAuth of a task in the trash',
  )

  await api
    .as(team.owner)
    .delete(API_ROUTES.workspace(team.slug).project().tasks(trashed.number))
  await api
    .as(team.owner)
    .post(API_ROUTES.workspace(team.slug).project('OLD').archive)

  return team
}
