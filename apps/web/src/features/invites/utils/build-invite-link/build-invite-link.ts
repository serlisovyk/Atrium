export function buildInviteLink(token: string) {
  return `${window.location.origin}/invite/${encodeURIComponent(token)}`
}
