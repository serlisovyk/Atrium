import {
  use,
  useEffect,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
} from 'react'
import { useTranslation } from 'react-i18next'
import { FILE_PURPOSE, toFileReference } from '@atrium/shared'
import { PictureWorkspaceContext } from '@shared/markdown'
import { getUploadErrorText, uploadFile } from '@shared/upload'
import { isPictureFile } from '@shared/utils/is-picture-file'
import { toPictureAlt } from '@shared/utils/to-picture-alt'
import { toUploadPlaceholder } from '@shared/utils/to-upload-placeholder'
import { RunningUploadsContext } from '../../contexts'
import type { PendingPicture, PictureFailure } from '../../types'
import {
  editTextarea,
  hasDraggedPicture,
  isWritable,
  replacePlaceholder,
} from '../../utils'

export function usePictureInsert() {
  const slug = use(PictureWorkspaceContext)

  const { t } = useTranslation()

  const formUploads = use(RunningUploadsContext)

  const [ownUploads] = useState(() => new Set<string>())

  const runningUploads = formUploads ?? ownUploads

  const controllersRef = useRef(new Set<AbortController>())

  const [uploadingCount, setUploadingCount] = useState(0)
  const [failures, setFailures] = useState<readonly PictureFailure[]>([])

  useEffect(() => {
    const controllers = controllersRef.current

    return () => controllers.forEach((controller) => controller.abort())
  }, [])

  const upload = async (
    textarea: HTMLTextAreaElement,
    workspaceSlug: string,
    picture: PendingPicture,
  ) => {
    const { key, alt, file } = picture

    const controller = new AbortController()
    const { signal } = controller

    controllersRef.current.add(controller)

    try {
      const { id } = await uploadFile({
        target: { purpose: FILE_PURPOSE.TEXT_IMAGE, slug: workspaceSlug },
        file,
        signal,
        onProgress: () => undefined,
      })

      if (signal.aborted) return

      replacePlaceholder(textarea, key, `![${alt}](${toFileReference(id)})`)
    } catch (error) {
      if (signal.aborted) return

      const text = getUploadErrorText(error, FILE_PURPOSE.TEXT_IMAGE, t)

      replacePlaceholder(textarea, key, '')
      setFailures((current) => [...current, { key, name: file.name, text }])
    } finally {
      controllersRef.current.delete(controller)
      runningUploads.delete(key)
      setUploadingCount((count) => count - 1)
    }
  }

  const insert = (
    textarea: HTMLTextAreaElement,
    workspaceSlug: string,
    files: readonly File[],
  ) => {
    const pictures: PendingPicture[] = []
    const placeholders: string[] = []

    for (const file of files) {
      const key = Math.random().toString(36).slice(2)
      const name = toPictureAlt(file.name)
      const alt = name === '' ? t('upload.textPicture.fallbackName') : name

      pictures.push({ key, alt, file })
      runningUploads.add(key)
      placeholders.push(
        toUploadPlaceholder(key, t('upload.textPicture.placeholder', { name: alt })),
      )
    }

    const { selectionStart, selectionEnd } = textarea
    const text = placeholders.join('\n')
    const caret = selectionStart + text.length

    setFailures([])
    setUploadingCount((count) => count + pictures.length)

    editTextarea(textarea, { start: selectionStart, end: selectionEnd, text })
    textarea.setSelectionRange(caret, caret)

    for (const picture of pictures) {
      void upload(textarea, workspaceSlug, picture)
    }
  }

  const take = (
    event: ClipboardEvent<HTMLTextAreaElement> | DragEvent<HTMLTextAreaElement>,
    files: FileList,
  ) => {
    const pictures = [...files].filter(isPictureFile)
    const textarea = event.currentTarget

    if (!slug || !isWritable(textarea) || pictures.length === 0) return

    event.preventDefault()
    textarea.focus()
    insert(textarea, slug, pictures)
  }

  const handlePaste = (event: ClipboardEvent<HTMLTextAreaElement>) => {
    const { clipboardData } = event

    if (clipboardData.getData('text/plain') !== '') return

    take(event, clipboardData.files)
  }

  const handleDragOver = (event: DragEvent<HTMLTextAreaElement>) => {
    const isTaken = isWritable(event.currentTarget)

    if (!slug || !isTaken || !hasDraggedPicture(event.dataTransfer)) return

    event.preventDefault()
    event.dataTransfer.dropEffect = 'copy'
  }

  const handleDrop = (event: DragEvent<HTMLTextAreaElement>) => {
    take(event, event.dataTransfer.files)
  }

  const isUploading = uploadingCount > 0

  const isRunning = (key: string) => runningUploads.has(key)

  return {
    isUploading,
    failures,
    isRunning,
    handlePaste,
    handleDragOver,
    handleDrop,
  }
}
