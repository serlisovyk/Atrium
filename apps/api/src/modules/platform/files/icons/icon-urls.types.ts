import type { LinkableFile } from '../files.types'

export type IconFile = LinkableFile

export interface WithIconFile {
  iconFile: IconFile | null
}

export interface IconLink {
  iconUrl: string | null
}

export type WithIconUrl<Row extends WithIconFile> = Omit<Row, 'iconFile'> & IconLink

export interface LockedIcon {
  iconFileId: string | null
}
