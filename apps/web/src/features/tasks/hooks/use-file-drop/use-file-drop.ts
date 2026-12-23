import { useEffect, useEffectEvent, useState } from 'react'
import type { UseFileDropProps } from '../../types'
import { listenFileDrop } from '../../utils'

export function useFileDrop({ anchorRef, isEnabled, onFiles }: UseFileDropProps) {
  const [isDragging, setIsDragging] = useState(false)

  const canDrop = useEffectEvent(() => isEnabled)
  const takeFiles = useEffectEvent(onFiles)

  useEffect(() => {
    const dialog = anchorRef.current?.closest('dialog')

    if (!dialog) return

    return listenFileDrop(dialog, {
      canDrop: () => canDrop(),
      onDraggingChange: setIsDragging,
      onFiles: (files) => takeFiles(files),
    })
  }, [anchorRef])

  return isDragging
}
