export function buildResetLink(token: string) {
  return `${window.location.origin}/reset/${encodeURIComponent(token)}`
}
