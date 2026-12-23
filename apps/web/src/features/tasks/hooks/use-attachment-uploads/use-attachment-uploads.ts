import { useEffect, useState } from 'react'
import { FILE_PURPOSE, TASK_ATTACHMENTS_MAX } from '@atrium/shared'
import { toUploadBody, uploadFile } from '@shared/upload'
import { useWorkspace } from '@features/workspaces'
import { ATTACHMENT_UPLOADS_AT_ONCE } from '../../constants'
import { useAddAttachmentMutation } from '../../queries'
import type { AttachmentUpload } from '../../types'
import {
  AttachmentsLimitError,
  createUploadQueue,
  toDeclaredFile,
} from '../../utils'

export function useAttachmentUploads(
  projectKey: string,
  taskNumber: number,
  attachmentCount: number,
) {
  const { slug } = useWorkspace()

  const { addAttachment } = useAddAttachmentMutation(slug, projectKey, taskNumber)

  const [uploads, setUploads] = useState<AttachmentUpload[]>([])
  const [queue] = useState(() => createUploadQueue(ATTACHMENT_UPLOADS_AT_ONCE))

  useEffect(() => () => queue.cancelAll(), [queue])

  const change = (id: string, changes: Partial<AttachmentUpload>) => {
    setUploads((current) => {
      return current.map((upload) => {
        return upload.id === id ? { ...upload, ...changes } : upload
      })
    })
  }

  const drop = (id: string) => {
    setUploads((current) => current.filter((upload) => upload.id !== id))
  }

  const send = async (id: string, file: File, signal: AbortSignal) => {
    change(id, { isStarted: true })

    try {
      const storedFile = await uploadFile({
        target: { purpose: FILE_PURPOSE.ATTACHMENT, slug },
        file,
        signal,
        onProgress: (progress) => change(id, { progress }),
      })

      signal.throwIfAborted()

      await addAttachment(storedFile.id)
      drop(id)
    } catch (error) {
      if (!signal.aborted) change(id, { error })
    }
  }

  const getRefusal = (file: File, takenCount: number) => {
    try {
      toUploadBody({ purpose: FILE_PURPOSE.ATTACHMENT, slug }, file)
    } catch (error) {
      return error
    }

    if (takenCount >= TASK_ATTACHMENTS_MAX) return new AttachmentsLimitError()
  }

  const addFiles = (files: readonly File[]) => {
    const running = uploads.filter(({ error }) => error === undefined)

    let takenCount = attachmentCount + running.length

    for (const chosen of files) {
      const file = toDeclaredFile(chosen)
      const id = crypto.randomUUID()
      const error = getRefusal(file, takenCount)

      setUploads((current) => [
        ...current,
        { id, name: file.name, progress: 0, isStarted: false, error },
      ])

      if (error !== undefined) continue

      takenCount += 1
      queue.add(id, (signal) => send(id, file, signal))
    }
  }

  const cancelUpload = (id: string) => {
    queue.cancel(id)
    drop(id)
  }

  const uploadingCount = uploads.filter(({ error }) => error === undefined).length

  return { uploads, uploadingCount, addFiles, cancelUpload }
}
