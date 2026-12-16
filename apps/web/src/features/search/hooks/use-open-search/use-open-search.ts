import { useSearchStore } from '../../search-store'

export function useOpenSearch() {
  return useSearchStore((state) => state.open)
}
