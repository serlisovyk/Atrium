import { findMentions } from '../find-mentions'

export function findMentionedUserIds(markdown: string): string[] {
  const userIds = findMentions(markdown).map(({ userId }) => userId)

  return [...new Set(userIds)]
}
