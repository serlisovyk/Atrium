import { useToastStore } from '../../toast-store'

export function useToastLink() {
  return useToastStore((state) => state.link)
}
