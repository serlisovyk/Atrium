export const CONDITION_SEPARATOR = ' AND '

export const AUDIT_EVENT_SELECT = {
  id: true,
  type: true,
  actorId: true,
  targetId: true,
  reason: true,
  details: true,
  createdAt: true,
} as const
