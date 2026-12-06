import { useToastStore } from '../../toast-store'

export function useCloseToast() {
  return useToastStore((state) => state.close)
}
