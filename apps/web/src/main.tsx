import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { App } from '@app/app'
import { Providers } from '@app/providers'
import { queryClient } from '@app/query-client'
import { applyTheme, useThemeStore } from '@features/preferences'
import '@shared/i18n'
import '@app/styles.css'

const rootElement = document.getElementById('root')

if (!rootElement) {
  throw new Error('The #root element is missing from index.html')
}

applyTheme(useThemeStore.getState().theme)

createRoot(rootElement).render(
  <StrictMode>
    <Providers queryClient={queryClient}>
      <App />
    </Providers>
  </StrictMode>,
)
