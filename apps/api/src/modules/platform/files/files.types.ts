import type { FilePurpose } from '@atrium/shared'
import type { Prisma, SelectQuery } from '@common/prisma'
import type {
  ASSIGNABLE_FILE_SELECT,
  FILE_LINK_SELECT,
  FILE_REJECTION_MESSAGE,
  FILE_SELECT,
  READY_WORKSPACE_FILE_SELECT,
} from './files.constants'

export type AssignableFile = Prisma.FileGetPayload<
  SelectQuery<typeof ASSIGNABLE_FILE_SELECT>
>

export type FileRow = Prisma.FileGetPayload<SelectQuery<typeof FILE_SELECT>>

export type LinkableFile = Prisma.FileGetPayload<
  SelectQuery<typeof FILE_LINK_SELECT>
>

export type ReadyWorkspaceFile = Prisma.FileGetPayload<
  SelectQuery<typeof READY_WORKSPACE_FILE_SELECT>
>

export interface FileOwner {
  uploadedById: string
  workspaceId: string | null
}

export interface FileLookup extends FileOwner {
  id: string
}

export interface NewFile extends FileOwner {
  purpose: FilePurpose
  key: string
  name: string
  mime: string
  size: number
}

export interface FileClaim {
  id: string
  claimedAt: Date
  staleBefore: Date
}

export interface PlacedFile {
  key: string
  mime: string
  size: number
  previewKey: string | null
}

export interface ReadyFile extends PlacedFile {
  id: string
  claimedAt: Date
}

export type FileRejection = keyof typeof FILE_REJECTION_MESSAGE

export interface RejectedFile {
  rejection: FileRejection
}

export type FileContent = PlacedFile | RejectedFile

export interface AssignableLookup {
  id: string
  uploadedById: string
  workspaceId?: string
}

export type ToFileUrl = (file: LinkableFile | null) => string | null
