export interface NewWorkspace {
  name: string
  slug: string
}

export interface WorkspaceDeletedPayload {
  workspaceId: string
  userIds: string[]
  projectIds: string[]
}
