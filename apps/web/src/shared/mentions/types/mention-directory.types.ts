export interface MentionDirectory {
  names: ReadonlyMap<string, string>
  currentUserId: string | null
}
