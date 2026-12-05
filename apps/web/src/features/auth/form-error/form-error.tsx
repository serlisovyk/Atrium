import { useTranslation } from 'react-i18next'
import type { FormErrorProps } from '../types'
import styles from './form-error.module.css'

export function FormError({ kind }: FormErrorProps) {
  const { t } = useTranslation()

  return (
    <p role="alert" className={styles.error}>
      {t(`auth.formError.${kind}`)}
    </p>
  )
}
