import { useEffect, useRef } from 'react'
import { useLocation } from '@tanstack/react-router'
import { isMotionReduced } from '@shared/utils/is-motion-reduced'
import type { ScrollToCommentOptions } from '../../types'
import { parseCommentAnchor, toCommentAnchor } from '../../utils'

export function useScrollToComment(options: ScrollToCommentOptions) {
  const { items, hasOlder, isFetchingOlder, loadOlder } = options

  const { hash } = useLocation()

  const commentId = parseCommentAnchor(hash)

  const scrolledId = useRef<string | null>(null)

  const isLoaded =
    commentId !== null &&
    items?.some(({ id, kind }) => kind === 'comment' && id === commentId) === true

  useEffect(() => {
    if (commentId === null || items === undefined) return

    if (!isLoaded) {
      if (hasOlder && !isFetchingOlder) loadOlder()

      return
    }

    if (scrolledId.current === commentId) return

    scrolledId.current = commentId

    document.getElementById(toCommentAnchor(commentId))?.scrollIntoView({
      block: 'center',
      behavior: isMotionReduced() ? 'auto' : 'smooth',
    })
  }, [commentId, items, isLoaded, hasOlder, isFetchingOlder, loadOlder])

  if (!isLoaded) return null

  return commentId
}
