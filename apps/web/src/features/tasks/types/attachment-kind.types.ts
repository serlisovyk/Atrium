export type AttachmentKind =
  | 'picture'
  | 'document'
  | 'spreadsheet'
  | 'slides'
  | 'archive'
  | 'video'
  | 'audio'
  | 'other'

export interface AttachmentKindPattern {
  kind: AttachmentKind
  pattern: RegExp
}
