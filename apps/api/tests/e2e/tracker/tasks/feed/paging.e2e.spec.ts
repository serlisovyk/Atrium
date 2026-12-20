import type { INestApplication } from '@nestjs/common'
import type { JwtService } from '@nestjs/jwt'
import type { App } from 'supertest/types'
import { afterAll, beforeAll, beforeEach, describe, expect, test } from 'vitest'
import { taskFeedResponseSchema, WORKSPACE_ROLE } from '@atrium/shared'
import { createTestApp } from '@tests/support/app/create-test-app'
import { resetFakePrisma } from '@tests/support/fake-prisma'
import { sendAs } from '@tests/support/http/bearer'
import { feedPath } from '@tests/support/paths/tasks'
import {
  addComment,
  addTaskEvent,
  seedCommentedTask,
} from '@tests/support/seed/tasks'

const { OWNER } = WORKSPACE_ROLE

const FIRST_MS = Date.UTC(2026, 11, 9, 10)

const MINUTE_MS = 60_000

const CREATED = { type: 'created', before: null, after: null } as const

let app: INestApplication
let jwtService: JwtService
let server: App

function atMinute(minute: number) {
  return new Date(FIRST_MS + minute * MINUTE_MS)
}

async function readPage(userId: string, query: string) {
  const response = await sendAs(
    server,
    jwtService,
    'get',
    userId,
    `${feedPath()}${query}`,
  )

  expect(response.status).toBe(200)

  return taskFeedResponseSchema.parse(response.body)
}

async function readAllPages(userId: string, limit: number) {
  const pages = []

  let query = `?limit=${limit}`

  for (;;) {
    const page = await readPage(userId, query)

    pages.push(page)

    if (!page.nextCursor) return pages

    query = `?limit=${limit}&cursor=${page.nextCursor}`
  }
}

function seedMixedFeed(count: number) {
  const seeded = seedCommentedTask()

  const { users, task } = seeded

  for (let minute = 0; minute < count; minute += 1) {
    if (minute % 2 === 0) {
      addTaskEvent(task.id, users[OWNER].id, CREATED, atMinute(minute))
    } else {
      addComment(task.id, users[OWNER].id, {
        body: `Comment ${minute}`,
        createdAt: atMinute(minute),
      })
    }
  }

  return seeded
}

beforeAll(async () => {
  ;({ app, server, jwtService } = await createTestApp())
})

afterAll(() => app.close())

beforeEach(resetFakePrisma)

describe('the pages of the feed of a task', () => {
  test('cuts the newest items first and points to the rest', async () => {
    const { users } = seedMixedFeed(5)

    const page = await readPage(users[OWNER].id, '?limit=2')

    expect(page.items.map(({ createdAt }) => createdAt)).toEqual([
      atMinute(4).toISOString(),
      atMinute(3).toISOString(),
    ])
    expect(page.nextCursor).toBe(`${atMinute(3).toISOString()}_${page.items[1]?.id}`)
  })

  test('walks the whole feed page by page with no repeat and no gap', async () => {
    const { users } = seedMixedFeed(7)

    const pages = await readAllPages(users[OWNER].id, 3)

    expect(pages.map(({ items }) => items.length)).toEqual([3, 3, 1])
    expect(
      pages.flatMap(({ items }) => items.map(({ createdAt }) => createdAt)),
    ).toEqual([6, 5, 4, 3, 2, 1, 0].map((minute) => atMinute(minute).toISOString()))
    expect(pages.at(-1)?.nextCursor).toBeNull()
  })

  test('has no next page when the feed ends exactly at the limit', async () => {
    const { users } = seedMixedFeed(4)

    const pages = await readAllPages(users[OWNER].id, 2)

    expect(pages.map(({ items }) => items.length)).toEqual([2, 2])
    expect(pages.at(-1)?.nextCursor).toBeNull()
  })

  test('has no next page when a single table holds exactly the limit', async () => {
    const { users, task } = seedCommentedTask()

    for (const minute of [0, 1]) {
      addComment(task.id, users[OWNER].id, { createdAt: atMinute(minute) })
    }

    const page = await readPage(users[OWNER].id, '?limit=2')

    expect(page.items).toHaveLength(2)
    expect(page.nextCursor).toBeNull()
  })

  test('keeps events and comments of one moment apart, ordered by id, across a page edge', async () => {
    const { users, task } = seedCommentedTask()

    const ids = [1, 2, 3, 4, 5].map(
      (digit) => `0199a1b2-c3d4-7e5f-8a6b-7c8d9e0f1a2${digit}`,
    )

    for (const [index, id] of ids.entries()) {
      if (index % 2 === 0) {
        addTaskEvent(task.id, users[OWNER].id, CREATED, atMinute(1), id)
      } else {
        addComment(task.id, users[OWNER].id, { id, createdAt: atMinute(1) })
      }
    }

    const pages = await readAllPages(users[OWNER].id, 2)

    expect(pages.flatMap(({ items }) => items.map(({ id }) => id))).toEqual(
      ids.toReversed(),
    )
  })

  test('answers an empty page for a cursor older than everything', async () => {
    const { users } = seedMixedFeed(3)

    const page = await readPage(
      users[OWNER].id,
      `?cursor=${atMinute(0).toISOString()}_00000000-0000-7000-8000-000000000000`,
    )

    expect(page).toEqual({ items: [], nextCursor: null })
  })

  test('starts from the newest item when the cursor is left out', async () => {
    const { users } = seedMixedFeed(3)

    const page = await readPage(users[OWNER].id, '')

    expect(page.items).toHaveLength(3)
    expect(page.items[0]?.createdAt).toBe(atMinute(2).toISOString())
  })
})
