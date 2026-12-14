export interface PendingWrite {
  timer: ReturnType<typeof setTimeout>
  text: string
}
