import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import request from 'supertest'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { errorResponseSchema } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { SESSION_ID } from '@tests/support/constants'
import { fakePrisma, resetFakePrisma } from '@tests/support/fake-prisma'
import { sentSqls } from '@tests/support/fakes/audit-log'
import { addUser } from '@tests/support/seed/users'

const AUDIT_PATH = '/api/v1/admin/audit'

const ADMIN_ID = 'f3d6bd39-0b1f-4f5c-8a23-3a4a0d9d5d11'

const ADA_ID = '0b9a2a52-6a6f-4a5e-9f4f-8f2b1c7f3e22'

let app: INestApplication
let jwtService: JwtService
let server: App

async function getAudit(userId: string, query: string) {
  const token = await jwtService.signAsync({ sub: userId, sid: SESSION_ID })

  return request(server)
    .get(`${AUDIT_PATH}${query}`)
    .set('Authorization', `Bearer ${token}`)
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp({
    config: { 'auth.adminEmails': ['admin@example.com'] },
  }))
})

afterAll(() => app.close())

beforeEach(() => {
  resetFakePrisma()
  addUser('Admin', { id: ADMIN_ID })
  addUser('Ada', { id: ADA_ID })
})

describe('GET /api/v1/admin/audit with filters', () => {
  test('sends every filter to both queries behind the scope of the events without a workspace', async () => {
    const query = `?type=account_banned&actorId=${ADMIN_ID}&searchTerm=ADA&from=2026-11-01&to=2026-11-30`

    const response = await getAudit(ADMIN_ID, query)

    const [ids, count] = sentSqls()

    const conditions = [
      ['account_banned'],
      ADMIN_ID,
      new Date('2026-11-01T00:00:00.000Z'),
      new Date('2026-12-01T00:00:00.000Z'),
      [ADA_ID],
      [ADA_ID],
      '%ADA%',
    ]

    expect(response.status).toBe(200)
    expect(ids?.strings.join('')).toContain('workspace_id IS NULL')
    expect(ids?.values).toEqual([...conditions, 20, 0])
    expect(count?.values).toEqual(conditions)
  })

  test('no longer filters by the old q parameter', async () => {
    const response = await getAudit(ADMIN_ID, '?q=ada')

    const [ids] = sentSqls()

    expect(response.status).toBe(200)
    expect(ids?.values).toEqual([20, 0])
  })

  test.each([
    ['searchTerm=', 'searchTerm'],
    ['type=login', 'type.0'],
    ['actorId=ada', 'actorId'],
    ['from=2026-13-01', 'from'],
    ['from=2026-11-02&to=2026-11-01', 'to'],
  ])('answers 400 for %s and names the field', async (query, field) => {
    const response = await getAudit(ADMIN_ID, `?${query}`)

    const { error } = errorResponseSchema.parse(response.body)

    expect(response.status).toBe(400)
    expect(error.code).toBe('VALIDATION_FAILED')
    expect(error.details).toHaveProperty(field)
  })

  test('answers 404 to an account that is not the admin, filters or not', async () => {
    const response = await getAudit(ADA_ID, '?searchTerm=ada&type=password_changed')

    expect(response.status).toBe(404)
    expect(fakePrisma.$queryRaw).not.toHaveBeenCalled()
  })

  test('answers 401 without a token', async () => {
    const response = await request(server).get(`${AUDIT_PATH}?searchTerm=ada`)

    expect(response.status).toBe(401)
  })
})
