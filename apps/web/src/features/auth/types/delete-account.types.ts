import type { OwnedWorkspacesDetails } from '@atrium/shared'

export interface DeleteAccountDialogProps {
  isOpen: boolean
  onClose: () => void
}

export interface OwnedWorkspaceListProps {
  workspaces: OwnedWorkspacesDetails['workspaces']
}
