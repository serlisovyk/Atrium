const DATE_PART_LENGTH = 2

function pad(value: number) {
  return String(value).padStart(DATE_PART_LENGTH, '0')
}

export function isOverdue(
  dueDate: string | null,
  closedAt: string | null,
  now: Date,
) {
  if (dueDate === null || closedAt !== null) return false

  const today = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`

  return dueDate < today
}
