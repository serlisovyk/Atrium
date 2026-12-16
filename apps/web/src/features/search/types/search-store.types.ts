export interface SearchState {
  isOpen: boolean
  openCount: number
  open: () => void
  close: () => void
}
