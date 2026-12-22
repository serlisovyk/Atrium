import type { Project, ProjectGuest } from '@atrium/shared'
import { GUEST_MEMBER } from '@features/members/testing'

export const PROJECT: Project = {
  id: '3f9c1b7e-2d4a-4e8f-9a6b-1c5d7e9f0a11',
  name: 'Website',
  key: 'WEB',
  description: 'The public site and its blog',
  archivedAt: null,
  sprintsEnabled: false,
  iconUrl: null,
  createdAt: '2026-12-08T10:00:00.000Z',
  updatedAt: '2026-12-08T10:00:00.000Z',
}

export const SECOND_PROJECT: Project = {
  id: '7a2e5c90-6b1d-4f3a-8c47-2d9e0b1a5f22',
  name: 'Mobile app',
  key: 'MOB',
  description: '',
  archivedAt: null,
  sprintsEnabled: false,
  iconUrl: null,
  createdAt: '2026-12-08T11:00:00.000Z',
  updatedAt: '2026-12-08T11:00:00.000Z',
}

export const ARCHIVED_PROJECT: Project = {
  id: 'c4d8a1f6-9e27-4b05-a3d1-6f8b2c7e4a33',
  name: 'Old site',
  key: 'OLD',
  description: 'Replaced by the new one',
  archivedAt: '2026-12-08T12:00:00.000Z',
  sprintsEnabled: false,
  iconUrl: null,
  createdAt: '2026-12-07T09:00:00.000Z',
  updatedAt: '2026-12-08T12:00:00.000Z',
}

export const SAMPLE_PROJECT: Project = {
  id: 'e1f2a3b4-5c6d-4e7f-8a9b-0c1d2e3f4a44',
  name: 'Sample project',
  key: 'DEMO',
  description: 'A project with tasks to look around in',
  archivedAt: null,
  sprintsEnabled: false,
  iconUrl: null,
  createdAt: '2026-12-16T10:00:00.000Z',
  updatedAt: '2026-12-16T10:00:00.000Z',
}

export const PROJECT_GUEST: ProjectGuest = {
  userId: GUEST_MEMBER.userId,
  name: GUEST_MEMBER.name,
  avatarUrl: null,
  email: GUEST_MEMBER.email,
  addedAt: '2026-12-08T13:00:00.000Z',
}
