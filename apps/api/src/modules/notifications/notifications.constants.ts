export const NOTIFICATION_SELECT = {
  id: true,
  type: true,
  data: true,
  readAt: true,
  createdAt: true,
  actor: { select: { id: true, name: true } },
  workspace: { select: { id: true, slug: true, name: true } },
  project: { select: { id: true, key: true, name: true } },
  task: {
    select: {
      id: true,
      number: true,
      title: true,
      deletedAt: true,
      project: { select: { key: true } },
    },
  },
} as const

export const NOTIFICATION_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const

export const NOTIFICATION_NOT_FOUND_MESSAGE = 'Notification not found'
