import { ACCEPT_SEPARATOR, WILDCARD_SUFFIX } from '../../constants'

export function isFileAccepted(file: File, accept: string) {
  const entries = accept
    .split(ACCEPT_SEPARATOR)
    .map((entry) => entry.trim().toLowerCase())
    .filter(Boolean)

  if (entries.length === 0) return true

  const name = file.name.toLowerCase()
  const type = file.type.toLowerCase()

  return entries.some((entry) => {
    if (entry.startsWith('.')) return name.endsWith(entry)
    if (entry.endsWith(WILDCARD_SUFFIX)) {
      return type.startsWith(entry.replace('*', ''))
    }
    return type === entry
  })
}
