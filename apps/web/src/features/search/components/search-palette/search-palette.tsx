import { useTranslation } from 'react-i18next'
import { Dialog } from '@atrium/ui'
import { useOpenWorkspace } from '@features/workspaces'
import { useCloseSearch, useIsSearchOpen, useSearchOpenCount } from '../../hooks'
import { SearchPaletteContent } from '../search-palette-content'

export function SearchPalette() {
  const { t } = useTranslation()

  const workspace = useOpenWorkspace()
  const isOpen = useIsSearchOpen()
  const openCount = useSearchOpenCount()
  const closeSearch = useCloseSearch()

  if (!workspace) return null

  return (
    <Dialog
      title={t('search.title')}
      placement="top"
      closeLabel={t('shell.close')}
      isOpen={isOpen}
      onClose={closeSearch}
    >
      <SearchPaletteContent
        key={openCount}
        slug={workspace.slug}
        onClose={closeSearch}
      />
    </Dialog>
  )
}
