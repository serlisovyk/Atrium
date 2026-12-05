export const INVITE_NOT_FOUND_MESSAGE = 'Invite not found'

export const INVITE_SELECT = {
  id: true,
  role: true,
  expiresAt: true,
  maxUses: true,
  usedCount: true,
  createdAt: true,
  createdBy: { select: { id: true, name: true } },
} as const

export const INVITE_ORDER = [{ createdAt: 'desc' }, { id: 'desc' }] as const
