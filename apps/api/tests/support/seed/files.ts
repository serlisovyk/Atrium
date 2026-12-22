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
    createdAt: new Date(),
    ...fields,
  }

  db.files.push(file)

  return file
}
