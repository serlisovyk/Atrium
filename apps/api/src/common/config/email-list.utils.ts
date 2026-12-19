import { EMAIL_LIST_SEPARATOR } from './config.constants'

export function toEmailList(value: string): string[] {
  if (!value) return []

  return value.split(EMAIL_LIST_SEPARATOR)
}
