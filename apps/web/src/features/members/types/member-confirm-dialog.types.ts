export interface MemberConfirmDialogProps {
  title: string
  description: string
  confirmLabel: string
  isOpen: boolean
  onConfirm: () => void
  onClose: () => void
}
