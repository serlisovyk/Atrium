import type { TaskAttachment } from '@atrium/shared'
import { AUTH_RESPONSE } from '@features/auth/testing'

const HOUR_MS = 60 * 60 * 1000

export const LINKS_EXPIRE_AT = new Date(Date.now() + 2 * HOUR_MS).toISOString()

export const PICTURE_ATTACHMENT: TaskAttachment = {
  id: 'c0000000-0000-4000-8000-000000000001',
  name: 'screenshot.png',
  mime: 'image/webp',
  size: 204_800,
  createdBy: {
    id: AUTH_RESPONSE.user.id,
    name: AUTH_RESPONSE.user.name,
    avatarUrl: null,
  },
  createdAt: '2026-12-22T10:00:00.000Z',
  url: 'https://s3.test/screenshot.webp',
  previewUrl: 'https://s3.test/screenshot-preview.webp',
  expiresAt: LINKS_EXPIRE_AT,
}

export const SECOND_PICTURE_ATTACHMENT: TaskAttachment = {
  ...PICTURE_ATTACHMENT,
  id: 'c0000000-0000-4000-8000-000000000003',
  name: 'diagram.png',
  url: 'https://s3.test/diagram.webp',
  previewUrl: 'https://s3.test/diagram-preview.webp',
}

export const DOCUMENT_ATTACHMENT: TaskAttachment = {
  id: 'c0000000-0000-4000-8000-000000000002',
  name: 'Звіт за грудень.pdf',
  mime: 'application/pdf',
  size: 1_572_864,
  createdBy: null,
  createdAt: '2026-12-22T11:00:00.000Z',
  url: 'https://s3.test/report.pdf',
  previewUrl: null,
  expiresAt: LINKS_EXPIRE_AT,
}
