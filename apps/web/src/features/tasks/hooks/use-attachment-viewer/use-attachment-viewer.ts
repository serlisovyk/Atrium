import { useState } from 'react'
import type { TaskAttachment } from '@atrium/shared'

export function useAttachmentViewer(attachments: readonly TaskAttachment[]) {
  const [openId, setOpenId] = useState<string>()

  const pictures = attachments.filter(({ previewUrl }) => previewUrl !== null)

  const index = pictures.findIndex(({ id }) => id === openId)

  const openPicture = (id: string) => setOpenId(id)
  const closePicture = () => setOpenId(undefined)

  const showByStep = (step: number) => {
    const next = pictures.at((index + step) % pictures.length)

    setOpenId(next?.id)
  }

  return {
    openedPicture: pictures[index],
    position: index + 1,
    count: pictures.length,
    openPicture,
    closePicture,
    showByStep,
  }
}
