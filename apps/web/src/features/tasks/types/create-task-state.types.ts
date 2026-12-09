export interface CreateTaskState {
  isOpen: boolean
  statusId: string | null
  open: (statusId?: string) => void
  close: () => void
}
