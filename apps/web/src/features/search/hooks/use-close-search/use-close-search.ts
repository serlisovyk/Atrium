import { useSearchStore } from '../../search-store'

export function useCloseSearch() {
  return useSearchStore((state) => state.close)
}
