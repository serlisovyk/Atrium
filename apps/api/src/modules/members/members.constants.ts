export const OWNER_CANNOT_LEAVE_MESSAGE = 'The owner cannot leave the workspace'

export const MEMBER_SELECT = {
  role: true,
  createdAt: true,
  user: { select: { id: true, name: true, email: true } },
} as const

export const MEMBER_ORDER = [
  { role: 'asc' },
  { createdAt: 'asc' },
  { userId: 'asc' },
] as const
