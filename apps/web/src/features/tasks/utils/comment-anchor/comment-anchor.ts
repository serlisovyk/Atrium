import { COMMENT_ANCHOR_PREFIX } from '../../constants'

export function toCommentAnchor(commentId: string) {
  return `${COMMENT_ANCHOR_PREFIX}${commentId}`
}

export function parseCommentAnchor(hash: string) {
  if (!hash.startsWith(COMMENT_ANCHOR_PREFIX)) return null

  return hash.slice(COMMENT_ANCHOR_PREFIX.length) || null
}
