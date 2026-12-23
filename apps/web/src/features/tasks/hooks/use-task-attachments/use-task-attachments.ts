import { useRef } from 'react'
import { useSessionQuery } from '@features/auth'
import { useWorkspace } from '@features/workspaces'
import { useTaskAttachmentsQuery } from '../../queries'
import type { TaskAttachmentsProps } from '../../types'
import { canRemoveAttachment } from '../../utils'
import { useAttachmentUploads } from '../use-attachment-uploads'
import { useAttachmentViewer } from '../use-attachment-viewer'
import { useFileDrop } from '../use-file-drop'

export function useTaskAttachments(props: TaskAttachmentsProps) {
  const { task, projectKey, isArchived } = props

  const { slug, role } = useWorkspace()

  const { user } = useSessionQuery()

  const headingRef = useRef<HTMLHeadingElement>(null)

  const { attachments, isError, refetch } = useTaskAttachmentsQuery(
    slug,
    projectKey,
    task.number,
  )

  const { uploads, uploadingCount, addFiles, cancelUpload } = useAttachmentUploads(
    projectKey,
    task.number,
    attachments?.length ?? task.attachmentCount,
  )

  const viewer = useAttachmentViewer(attachments ?? [])

  const canAdd = !isArchived

  const isDragging = useFileDrop({
    anchorRef: headingRef,
    isEnabled: canAdd,
    onFiles: addFiles,
  })

  const rows = (attachments ?? []).map((attachment) => ({
    attachment,
    canRemove: canRemoveAttachment(role, user?.id, attachment, isArchived),
  }))

  const isFailed = isError && attachments === undefined
  const isPending = !isFailed && attachments === undefined
  const isEmpty = attachments?.length === 0

  const reload = () => {
    void refetch()
  }

  const focusHeading = () => headingRef.current?.focus()

  const removeUpload = (id: string) => {
    cancelUpload(id)
    focusHeading()
  }

  return {
    headingRef,
    rows,
    uploads,
    uploadingCount,
    canAdd,
    isDragging,
    addFiles,
    removeUpload,
    isPending,
    isFailed,
    isEmpty,
    reload,
    refetch,
    focusHeading,
    viewer,
  }
}
