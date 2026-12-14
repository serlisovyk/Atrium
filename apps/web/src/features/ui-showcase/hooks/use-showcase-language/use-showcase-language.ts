import { useEffect } from 'react'
import { useTranslation } from 'react-i18next'
import { getCurrentLanguage, i18n, type Language } from '@shared/i18n'

export function useShowcaseLanguage() {
  const { i18n: current } = useTranslation()

  useEffect(() => {
    const initial = i18n.language

    return () => {
      void i18n.changeLanguage(initial)
    }
  }, [])

  const changeLanguage = (next: Language) => {
    void i18n.changeLanguage(next)
  }

  return { language: getCurrentLanguage(current.language), changeLanguage }
}
