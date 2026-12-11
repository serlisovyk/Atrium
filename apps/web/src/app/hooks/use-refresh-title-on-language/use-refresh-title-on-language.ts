import { useRouter } from '@tanstack/react-router'
import { useEffect } from 'react'
import { i18n } from '@shared/i18n'

export function useRefreshTitleOnLanguage() {
  const router = useRouter()

  useEffect(() => {
    const refresh = () => {
      void router.invalidate()
    }

    i18n.on('languageChanged', refresh)

    return () => {
      i18n.off('languageChanged', refresh)
    }
  }, [router])
}
