import type { TrashedTask } from '@atrium/shared'
import { OWNER_MEMBER, REGULAR_MEMBER } from '@features/members/testing'

export const TRASHED_FOOTER: TrashedTask = {
  id: 'b0000000-0000-4000-8000-000000000011',
  number: 11,
  key: 'WEB-11',
  title: 'Draw the footer',
  deletedAt: '2026-12-15T10:00:00.000Z',
  purgeAt: '2027-01-14T10:00:00.000Z',
  deletedBy: { id: REGULAR_MEMBER.userId, name: 'Linus', avatarUrl: null },
  subtaskCount: 2,
  parentKey: null,
  creatorId: OWNER_MEMBER.userId,
}

export const TRASHED_CONTACT: TrashedTask = {
  id: 'b0000000-0000-4000-8000-000000000012',
  number: 12,
  key: 'WEB-12',
  title: 'Write the contact page',
  deletedAt: '2026-12-14T08:30:00.000Z',
  purgeAt: '2027-01-13T08:30:00.000Z',
  deletedBy: { id: OWNER_MEMBER.userId, name: 'Ada', avatarUrl: null },
  subtaskCount: 0,
  parentKey: null,
  creatorId: REGULAR_MEMBER.userId,
}

export const TRASHED_SUBTASK: TrashedTask = {
  id: 'b0000000-0000-4000-8000-000000000013',
  number: 13,
  key: 'WEB-13',
  title: 'Pick the icons',
  deletedAt: '2026-12-13T08:30:00.000Z',
  purgeAt: '2027-01-12T08:30:00.000Z',
  deletedBy: null,
  subtaskCount: 0,
  parentKey: 'WEB-11',
  creatorId: OWNER_MEMBER.userId,
}

export const TRASH: readonly TrashedTask[] = [TRASHED_FOOTER, TRASHED_CONTACT]
