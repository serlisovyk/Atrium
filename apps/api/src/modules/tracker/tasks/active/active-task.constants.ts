export const ACTIVE_TASK = { deletedAt: null } as const

export const TRASHED_TASK = { deletedAt: { not: null } } as const
