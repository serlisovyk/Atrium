import { randomUUID } from 'node:crypto'
import type { File } from '@common/prisma/generated/client'
import { db } from '@tests/support/fake-prisma'

export function addFile(fields: Partial<File> = {}) {
  const file: File = {
    id: randomUUID(),
    workspaceId: null,
    uploadedById: randomUUID(),
    purpose: 'attachment',
    key: `tmp/${randomUUID()}`,
    name: 'notes.txt',
    mime: 'text/plain',
    size: 1,
    status: 'pending',
    claimedAt: null,
    releasedAt: null,
    createdAt: new Date(),
    ...fields,
  }

  db.files.push(file)

  return file
}

export function addAvatarFile(userId: string, fields: Partial<File> = {}) {
  return addFile({
    uploadedById: userId,
    purpose: 'avatar',
    key: `users/${userId}/${randomUUID()}`,
    name: 'me.png',
    mime: 'image/webp',
    status: 'ready',
    ...fields,
  })
}

export function giveAvatar(userId: string) {
  const file = addAvatarFile(userId)

  const user = db.users.find(({ id }) => id === userId)

  if (user) user.avatarFileId = file.id

  return file
}
