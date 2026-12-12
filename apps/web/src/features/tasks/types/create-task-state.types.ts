export interface CreateTaskState {
  isOpen: boolean
  statusId: string | null
  isFromTemplate: boolean
  openCount: number
  open: (statusId?: string) => void
  openFromTemplate: (statusId?: string) => void
  close: () => void
}
