import { useEffect, useRef, useState } from 'react'
import { useMutation } from '@tanstack/react-query'
import { useTranslation } from 'react-i18next'
import type { UploadTarget } from '../types'
import { getUploadErrorText } from '../utils/get-upload-error-text'
import { uploadFile as sendFile } from '../utils/upload-file'

export function useUploadFileMutation(target: UploadTarget) {
  const { t } = useTranslation()

  const controllerRef = useRef<AbortController>(null)

  const { mutateAsync, isPending, error, reset } = useMutation({
    mutationFn: sendFile,
  })

  const [sentPercent, setSentPercent] = useState(0)

  const progress = isPending ? sentPercent : undefined
  const errorMessage = error
    ? getUploadErrorText(error, target.purpose, t)
    : undefined

  useEffect(() => () => controllerRef.current?.abort(), [])

  async function uploadFile(file: File) {
    controllerRef.current?.abort()

    const controller = new AbortController()

    controllerRef.current = controller

    const { signal } = controller

    setSentPercent(0)

    try {
      const storedFile = await mutateAsync({
        target,
        file,
        signal,
        onProgress: setSentPercent,
      })

      if (signal.aborted) return

      return storedFile
    } catch {
      return
    }
  }

  function cancelUpload() {
    controllerRef.current?.abort()
    reset()
  }

  return { uploadFile, cancelUpload, progress, errorMessage, isPending }
}
