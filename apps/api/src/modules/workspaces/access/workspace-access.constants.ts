export const WORKSPACE_SELECT = {
  id: true,
  name: true,
  slug: true,
  createdAt: true,
} as const

export const MEMBERSHIP_SELECT = { id: true, role: true } as const

export const WORKSPACE_CONTEXT_SELECT = {
  role: true,
  workspace: { select: WORKSPACE_SELECT },
} as const
