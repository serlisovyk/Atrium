import { randomUUID } from 'node:crypto'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import {
  errorResponseSchema,
  fileLinksResponseSchema,
  WORKSPACE_ROLE,
} from '@atrium/shared'
import { createTestApp, type TestApp } from '@tests/support/app/create-test-app'
import { TEAM_SLUG } from '@tests/support/constants'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { API_ROUTES } from '@tests/support/http/api-routes'
import { addFile } from '@tests/support/seed/files'
import { seedTeam } from '@tests/support/seed/workspaces'

const HOUR = 60 * 60 * 1000

let harness: TestApp
let team: ReturnType<typeof seedTeam>

beforeAll(async () => {
  harness = await createTestApp()
})

beforeEach(() => {
  resetFakePrisma()
  team = seedTeam()
})

afterAll(() => harness.app.close())

const path = API_ROUTES.workspace(TEAM_SLUG).fileLinks

function addReadyFile(workspaceId: string, fields = {}) {
  return addFile({
    workspaceId,
    status: 'ready',
    key: `workspaces/${workspaceId}/${randomUUID()}`,
    ...fields,
  })
}

function ask(userId: string, ids: string[]) {
  return harness.api.as(userId).post(path, { ids })
}

async function linksOf(ids: string[]) {
  const response = await ask(team.users.member.id, ids)

  expect(response.status).toBe(200)

  return fileLinksResponseSchema.parse(response.body).links
}

function paramsOf(url: string) {
  return Object.fromEntries(new URL(url).searchParams)
}

describe('POST /api/v1/workspaces/:slug/files/links', () => {
  test.each([WORKSPACE_ROLE.OWNER, WORKSPACE_ROLE.ADMIN, WORKSPACE_ROLE.MEMBER])(
    'gives the %s a link to a file of the workspace',
    async (role) => {
      const file = addReadyFile(team.teamId)

      const response = await ask(team.users[role].id, [file.id])

      const { links } = fileLinksResponseSchema.parse(response.body)

      expect(links).toEqual([expect.objectContaining({ id: file.id })])
      expect(new URL(links[0]?.url ?? '').pathname).toContain(file.key)
    },
  )

  test('signs for two hours from the start of the current hour', async () => {
    const file = addReadyFile(team.teamId)
    const before = Math.floor(Date.now() / HOUR) * HOUR

    const [link] = await linksOf([file.id])

    const { signedAt, expires } = paramsOf(link?.url ?? '')
    const signed = Date.parse(signedAt ?? '')

    expect([before, before + HOUR]).toContain(signed)
    expect(expires).toBe('7200')
    expect(Date.parse(link?.expiresAt ?? '')).toBe(signed + 2 * HOUR)
  })

  test('leaves out what the caller may not read', async () => {
    const mine = addReadyFile(team.teamId)
    const other = seedTeam('other')
    const foreign = addReadyFile(other.teamId)
    const pending = addFile({ workspaceId: team.teamId })
    const account = addFile({ status: 'ready', uploadedById: randomUUID() })

    const links = await linksOf([
      mine.id,
      foreign.id,
      pending.id,
      account.id,
      randomUUID(),
      mine.id,
    ])

    expect(links.map(({ id }) => id)).toEqual([mine.id])
  })

  test('answers an image inline and another file as a download', async () => {
    const image = addReadyFile(team.teamId, { mime: 'image/webp' })
    const report = addReadyFile(team.teamId, {
      mime: 'application/pdf',
      name: 'Звіт "1".pdf',
    })

    const links = await linksOf([image.id, report.id])

    const params = new Map(links.map(({ id, url }) => [id, paramsOf(url)] as const))

    expect(params.get(image.id)).toMatchObject({
      type: 'image/webp',
      disposition: `inline; filename="notes.txt"; filename*=UTF-8''notes.txt`,
    })
    expect(params.get(report.id)).toMatchObject({
      type: 'application/pdf',
      disposition: `attachment; filename="____ _1_.pdf"; filename*=UTF-8''%D0%97%D0%B2%D1%96%D1%82%20%221%22.pdf`,
    })
  })

  test('gives a guest a link to the picture of a text they uploaded', async () => {
    const own = addReadyFile(team.teamId, {
      purpose: 'text_image',
      uploadedById: team.users.guest.id,
    })

    const response = await ask(team.users.guest.id, [own.id])

    const { links } = fileLinksResponseSchema.parse(response.body)

    expect(links.map(({ id }) => id)).toEqual([own.id])
  })

  test.each(['attachment', 'project_icon', 'workspace_icon'] as const)(
    'gives a guest no link to their own %s',
    async (purpose) => {
      const file = addReadyFile(team.teamId, {
        purpose,
        uploadedById: team.users.guest.id,
      })

      const response = await ask(team.users.guest.id, [file.id])

      expect(response.status).toBe(200)
      expect(fileLinksResponseSchema.parse(response.body).links).toEqual([])
    },
  )

  test('gives a guest no link to a picture of another that no text holds', async () => {
    const foreign = addReadyFile(team.teamId, { purpose: 'text_image' })

    const response = await ask(team.users.guest.id, [foreign.id])

    expect(fileLinksResponseSchema.parse(response.body).links).toEqual([])
  })

  test('answers 404 to a stranger and 401 without a token', async () => {
    const stranger = seedTeam('other').users.owner.id
    const file = addReadyFile(team.teamId)

    const ofStranger = await ask(stranger, [file.id])
    const anonymous = await harness.api.anonymous.post(path, { ids: [file.id] })

    expect([ofStranger.status, anonymous.status]).toEqual([404, 401])
  })

  test.each([
    ['no ids', {}, 'ids'],
    ['an empty list', { ids: [] }, 'ids'],
    ['101 ids', { ids: Array.from({ length: 101 }, () => randomUUID()) }, 'ids'],
    ['a value that is not a uuid', { ids: ['tmp'] }, 'ids.0'],
  ])('answers 400 to %s', async (_, body, field) => {
    const response = await harness.api.as(team.users.member.id).post(path, body)

    expect(response.status).toBe(400)
    expect(errorResponseSchema.parse(response.body).error.details).toHaveProperty([
      field,
    ])
  })
})
