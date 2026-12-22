import { randomUUID } from 'node:crypto'
import type { File, Project } from '@common/prisma/generated/client'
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
    attachedAt: null,
    previewKey: null,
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

export function addIconFile(workspaceId: string, fields: Partial<File> = {}) {
  return addFile({
    workspaceId,
    purpose: 'workspace_icon',
    key: `workspaces/${workspaceId}/${randomUUID()}`,
    name: 'logo.png',
    mime: 'image/webp',
    status: 'ready',
    ...fields,
  })
}

export function giveWorkspaceIcon(workspaceId: string) {
  const file = addIconFile(workspaceId)

  const workspace = db.workspaces.find(({ id }) => id === workspaceId)

  if (workspace) workspace.iconFileId = file.id

  return file
}

export function giveProjectIcon(project: Project) {
  const file = addIconFile(project.workspaceId, { purpose: 'project_icon' })

  project.iconFileId = file.id

  return file
}
