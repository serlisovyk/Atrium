import { useTranslation } from 'react-i18next'

export function useDateFieldLabels() {
  const { t, i18n } = useTranslation()

  const labels = {
    today: t('forms.date.today'),
    tomorrow: t('forms.date.tomorrow'),
    nextMonday: t('forms.date.nextMonday'),
    inOneWeek: t('forms.date.inOneWeek'),
    clear: t('forms.date.clear'),
    previousMonth: t('forms.date.previousMonth'),
    nextMonth: t('forms.date.nextMonth'),
  }

  return { locale: i18n.language, labels, placeholder: t('forms.date.empty') }
}
