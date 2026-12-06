export interface ConfirmDialogProps {
  title: string
  description: string
  confirmLabel: string
  cancelLabel: string
  closeLabel: string
  isOpen: boolean
  onConfirm: () => void
  onClose: () => void
}
