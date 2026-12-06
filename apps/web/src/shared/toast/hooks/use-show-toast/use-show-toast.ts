import { useToastStore } from '../../toast-store'

export function useShowToast() {
  return useToastStore((state) => state.show)
}
