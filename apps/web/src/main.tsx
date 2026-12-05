import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@app/app'
import { Providers } from '@app/providers'
import { applyTheme, useThemeStore } from '@features/preferences'
import '@shared/i18n'
import '@fontsource-variable/geologica'
import '@atrium/ui/styles.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('The #root element is missing from index.html')
}

applyTheme(useThemeStore.getState().theme)

createRoot(rootElement).render(
  <StrictMode>
    <Providers>
      <App />
    </Providers>
  </StrictMode>,
)
