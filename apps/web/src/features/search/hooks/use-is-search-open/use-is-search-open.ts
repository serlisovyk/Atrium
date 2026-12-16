import { useSearchStore } from '../../search-store'

export function useIsSearchOpen() {
  return useSearchStore((state) => state.isOpen)
}
