import { useToastStore } from '../../toast-store'

export function useShowToastWithAction() {
  return useToastStore((state) => state.showWithAction)
}
