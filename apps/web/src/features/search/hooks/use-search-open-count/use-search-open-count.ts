import { useSearchStore } from '../../search-store'

export function useSearchOpenCount() {
  return useSearchStore((state) => state.openCount)
}
