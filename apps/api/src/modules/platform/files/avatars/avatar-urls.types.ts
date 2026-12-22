import type { LinkableFile } from '../files.types'

export type AvatarFile = LinkableFile

export interface WithAvatarFile {
  avatarFile: AvatarFile | null
}

export type ToAvatarUrl = (file: AvatarFile | null) => string | null

export interface AvatarLink {
  avatarUrl: string | null
}

export type WithAvatarUrl<Row extends WithAvatarFile> = Omit<Row, 'avatarFile'> &
  AvatarLink
