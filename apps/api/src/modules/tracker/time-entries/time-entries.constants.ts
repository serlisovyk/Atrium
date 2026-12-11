export const TIME_ENTRY_SELECT = {
  id: true,
  taskId: true,
  authorId: true,
  date: true,
  minutes: true,
  note: true,
  createdAt: true,
  updatedAt: true,
} as const

export const TIME_ENTRY_ORDER = [
  { date: 'desc' },
  { createdAt: 'desc' },
  { id: 'desc' },
] as const
