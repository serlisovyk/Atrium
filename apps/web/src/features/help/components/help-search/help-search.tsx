import { useNavigate } from '@tanstack/react-router'
import { useTranslation } from 'react-i18next'
import { TextField } from '@atrium/ui'
import { useSearchText } from '@shared/filters'
import { useHelpQuery } from '../../hooks'

export function HelpSearch() {
  const { t } = useTranslation()

  const navigate = useNavigate()

  const query = useHelpQuery()

  const { text, setText } = useSearchText(query || undefined, (value) => {
    void navigate({
      to: '.',
      search: (previous) => ({ ...previous, searchTerm: value }),
      replace: true,
    })
  })

  return (
    <TextField
      type="search"
      label={t('help.search.label')}
      value={text}
      onChange={(event) => setText(event.target.value)}
    />
  )
}
