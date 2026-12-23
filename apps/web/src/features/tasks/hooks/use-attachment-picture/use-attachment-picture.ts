import { useState } from 'react'
import type { PictureFailure } from '../../types'

export function useAttachmentPicture(url: string, refetch: () => Promise<unknown>) {
  const [loadedUrl, setLoadedUrl] = useState<string>()
  const [failure, setFailure] = useState<PictureFailure>()

  const isBroken = failure?.url === url
  const isRefetching = isBroken && failure.isRefetching
  const isFailed = isBroken && !failure.isRefetching
  const isLoading = !isBroken && loadedUrl !== url

  const handleLoad = () => setLoadedUrl(url)

  const fetchAgain = async () => {
    setLoadedUrl(undefined)
    setFailure({ url, isRefetching: true })
    await refetch()
  }

  const handleError = async () => {
    await fetchAgain()
    setFailure({ url, isRefetching: false })
  }

  const retry = async () => {
    await fetchAgain()
    setFailure(undefined)
  }

  return {
    isBroken,
    isFailed,
    isSpinning: isLoading || isRefetching,
    isLoading,
    handleLoad,
    handleError: () => void handleError(),
    retry: () => void retry(),
  }
}
