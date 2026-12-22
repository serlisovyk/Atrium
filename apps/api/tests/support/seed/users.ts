import { randomUUID } from 'node:crypto'
import type { User } from '@common/prisma/generated/client'
import { hashToken } from '@shared/utils'
import { db } from '@tests/support/fake-prisma'

export function addUser(name: string, changes: Partial<User> = {}) {
  const user: User = {
    id: randomUUID(),
    email: `${name.toLowerCase()}@example.com`,
    name,
    language: 'uk',
    theme: 'system',
    textSize: 'standard',
    highContrast: false,
    underlineLinks: false,
    reduceMotion: false,
    passwordHash: 'hash',
    bannedAt: null,
    banReason: null,
    lastWorkspaceId: null,
    avatarFileId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    ...changes,
  }

  db.users.push(user)

  return user
}

export function userByEmail(email: string) {
  return db.users.find((user) => user.email === email)
}

export function banUser(email: string) {
  const user = userByEmail(email)

  if (user) user.bannedAt = new Date()
}

export function refreshTokenOf(token: string) {
  return db.refreshTokens.find(({ tokenHash }) => tokenHash === hashToken(token))
}

export function setRotatedAgo(token: string, milliseconds: number) {
  const row = refreshTokenOf(token)

  if (row) row.rotatedAt = new Date(Date.now() - milliseconds)
}
