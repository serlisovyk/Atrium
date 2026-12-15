import { useToastStore } from '../../toast-store'

export function useToastAction() {
  return useToastStore((state) => state.action)
}
