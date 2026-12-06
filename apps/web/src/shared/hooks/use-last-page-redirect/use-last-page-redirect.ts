import { useEffect } from 'react'
import type { LastPageRedirectOptions } from '../types'

export function useLastPageRedirect(options: LastPageRedirectOptions) {
  const { page, pageCount, isSettled, replacePage } = options

  const lastPage = Math.max(pageCount, 1)

  useEffect(() => {
    if (isSettled && page > lastPage) replacePage(lastPage)
  }, [isSettled, page, lastPage, replacePage])
}
