import { useSearch } from '@tanstack/react-router'

export function useHelpQuery() {
  const { searchTerm } = useSearch({ from: '/help' })

  return searchTerm ?? ''
}
