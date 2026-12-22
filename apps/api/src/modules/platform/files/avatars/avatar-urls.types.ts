import type { LinkableFile, ToFileUrl } from '../files.types'

export type AvatarFile = LinkableFile

export interface WithAvatarFile {
  avatarFile: AvatarFile | null
}

export type ToAvatarUrl = ToFileUrl

export interface AvatarLink {
  avatarUrl: string | null
}

export type WithAvatarUrl<Row extends WithAvatarFile> = Omit<Row, 'avatarFile'> &
  AvatarLink
