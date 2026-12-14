import { useEffect, useState } from 'react'
import { applyTheme } from '@features/preferences'
import { getCurrentTheme, getThemeAttribute } from '../../utils'
import type { ShowcaseTheme } from '../../types'

export function useShowcaseTheme() {
  const [theme, setTheme] = useState(getCurrentTheme)

  useEffect(() => {
    const initial = getThemeAttribute()

    return () => applyTheme(initial, { animated: false })
  }, [])

  const changeTheme = (next: ShowcaseTheme) => {
    applyTheme(next)
    setTheme(next)
  }

  return { theme, changeTheme }
}
