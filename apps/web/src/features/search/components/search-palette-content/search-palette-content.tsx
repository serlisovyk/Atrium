import { useTranslation } from 'react-i18next'
import { TextField } from '@atrium/ui'
import { useSearchPalette } from '../../hooks'
import type { SearchPaletteContentProps } from '../../types'
import { SearchResultGroup } from '../search-result-group'
import { SearchState } from '../search-state'
import styles from './search-palette-content.module.css'

export function SearchPaletteContent({ slug, onClose }: SearchPaletteContentProps) {
  const { t } = useTranslation()

  const palette = useSearchPalette(slug, onClose)
  const { listId, text, searchTerm, state, groups, activeId } = palette

  const isListShown = state === 'list'

  return (
    <div className={styles.content}>
      <TextField
        label={t('search.label')}
        placeholder={t('search.placeholder')}
        role="combobox"
        autoComplete="off"
        value={text}
        aria-expanded={isListShown}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={activeId}
        onChange={palette.handleChange}
        onKeyDown={palette.handleKeyDown}
      />
      <div
        id={listId}
        role="listbox"
        aria-label={t('search.results')}
        className={styles.list}
      >
        {groups.map((group) => (
          <SearchResultGroup
            key={group.id}
            group={group}
            activeId={activeId}
            searchTerm={searchTerm}
            onActivate={palette.setActiveId}
            onSelect={palette.select}
          />
        ))}
      </div>
      {!isListShown && (
        <SearchState state={state} searchTerm={searchTerm} onRetry={palette.retry} />
      )}
    </div>
  )
}
