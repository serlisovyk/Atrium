import { useToastStore } from '../../toast-store'

export function useToastMessage() {
  return useToastStore((state) => state.message)
}
