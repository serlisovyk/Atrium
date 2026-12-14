import { useSearch } from '@tanstack/react-router'

export function useHelpQuery() {
  const { q } = useSearch({ from: '/help' })

  return q ?? ''
}
