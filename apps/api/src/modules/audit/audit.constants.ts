export const AUDIT_EVENT_SELECT = {
  id: true,
  type: true,
  actorId: true,
  targetId: true,
  reason: true,
  details: true,
  createdAt: true,
} as const

export const CONDITION_SEPARATOR = ' AND '
