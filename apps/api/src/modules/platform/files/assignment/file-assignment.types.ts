import type { FilePurpose } from '@atrium/shared'

export interface TakenFile {
  id: string
  uploadedById: string
  workspaceId?: string
  purpose: FilePurpose
}
