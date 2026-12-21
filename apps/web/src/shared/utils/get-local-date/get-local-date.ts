const DATE_PART_LENGTH = 2

function pad(value: number) {
  return String(value).padStart(DATE_PART_LENGTH, '0')
}

export function getLocalDate(now: Date) {
  return `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())}`
}
