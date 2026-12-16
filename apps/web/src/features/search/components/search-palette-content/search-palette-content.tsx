import { useTranslation } from 'react-i18next'
import { TextField } from '@atrium/ui'
import { STEP_PLACEHOLDER_KEYS } from '../../constants'
import { useSearchPalette } from '../../hooks'
import type { SearchPaletteContentProps } from '../../types'
import { SearchResultGroup } from '../search-result-group'
import { SearchState } from '../search-state'
import styles from './search-palette-content.module.css'

export function SearchPaletteContent({ slug, onClose }: SearchPaletteContentProps) {
  const { t } = useTranslation()

  const palette = useSearchPalette(slug, onClose)
  const { listId, text, searchTerm, step, state, groups, activeId } = palette

  const isListShown = groups.length > 0

  const label = step ? t(`commands.${step.id}.title`) : t('search.label')

  const placeholder = step?.targetKind
    ? t(STEP_PLACEHOLDER_KEYS[step.targetKind])
    : t('search.placeholder')

  return (
    <div className={styles.content}>
      <TextField
        label={label}
        placeholder={placeholder}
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
      {state !== 'list' && (
        <SearchState state={state} searchTerm={searchTerm} onRetry={palette.retry} />
      )}
    </div>
  )
}
