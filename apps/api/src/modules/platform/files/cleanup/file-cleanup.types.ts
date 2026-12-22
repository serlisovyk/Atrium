export interface AbandonedFiles {
  createdBefore: Date
  staleBefore: Date
  take: number
}

export interface WorkspaceFiles {
  workspaceId: string
  staleBefore: Date
  afterId: string | undefined
  take: number
}

export interface FileRemovalCount {
  removed: number
  failed: number
}
