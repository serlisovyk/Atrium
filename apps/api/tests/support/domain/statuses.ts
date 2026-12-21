import {
  DEFAULT_LANGUAGE,
  DEFAULT_STATUSES,
  statusesResponseSchema,
} from '@atrium/shared'
import { PROJECT_KEY } from '@tests/support/constants'
import type { ApiClient } from '@tests/support/http/api-client'
import { API_ROUTES } from '@tests/support/http/api-routes'
import type { Session, Team } from '@tests/support/integration/types'

export const WEBSITE = { name: 'Website', key: PROJECT_KEY }

const DEFAULT_SET = DEFAULT_STATUSES[DEFAULT_LANGUAGE]

export const BACKLOG: string = DEFAULT_SET[0].name
export const TODO: string = DEFAULT_SET[1].name
export const IN_PROGRESS: string = DEFAULT_SET[2].name
export const REVIEW: string = DEFAULT_SET[3].name
export const DONE: string = DEFAULT_SET[4].name
export const CANCELED: string = DEFAULT_SET[5].name

export const DEFAULT_NAMES = [BACKLOG, TODO, IN_PROGRESS, REVIEW, DONE, CANCELED]

export function postProject(
  api: ApiClient,
  session: Session,
  team: Pick<Team, 'slug'>,
  body: object = WEBSITE,
) {
  return api.as(session).post(API_ROUTES.workspace(team.slug).projects, body)
}

export async function statusNamesOf(api: ApiClient, session: Session, path: string) {
  const response = await api.as(session).get(path)

  return statusesResponseSchema.parse(response.body).statuses.map(({ name }) => name)
}

export async function statusesOf(api: ApiClient, session: Session, path: string) {
  const response = await api.as(session).get(path)

  return statusesResponseSchema.parse(response.body).statuses
}
