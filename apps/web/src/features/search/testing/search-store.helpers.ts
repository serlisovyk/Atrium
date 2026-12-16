import { useSearchStore } from '../search-store'

export function isSearchOpen() {
  return useSearchStore.getState().isOpen
}

export function resetSearchStore() {
  useSearchStore.setState({ isOpen: false, openCount: 0 })
}
