import type { TimeEntry } from '@atrium/shared'
import { ADMIN_MEMBER, OWNER_MEMBER } from '@features/members/testing'
import { FOOTER_TASK } from './task.fixture'

export const OWN_TIME_ENTRY: TimeEntry = {
  id: 'f0000000-0000-4000-8000-000000000001',
  taskId: FOOTER_TASK.id,
  author: { id: OWNER_MEMBER.userId, name: OWNER_MEMBER.name, avatarUrl: null },
  date: '2026-12-10',
  minutes: 90,
  note: 'Review of the layout',
  createdAt: '2026-12-10T10:00:00.000Z',
  updatedAt: '2026-12-10T10:00:00.000Z',
}

export const OTHER_TIME_ENTRY: TimeEntry = {
  id: 'f0000000-0000-4000-8000-000000000002',
  taskId: FOOTER_TASK.id,
  author: { id: ADMIN_MEMBER.userId, name: ADMIN_MEMBER.name, avatarUrl: null },
  date: '2026-12-09',
  minutes: 30,
  note: '',
  createdAt: '2026-12-09T10:00:00.000Z',
  updatedAt: '2026-12-09T10:00:00.000Z',
}

export const TIME_ENTRIES: readonly TimeEntry[] = [OWN_TIME_ENTRY, OTHER_TIME_ENTRY]
