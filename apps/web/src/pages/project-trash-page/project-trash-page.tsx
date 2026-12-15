import { useTranslation } from 'react-i18next'
import { ProjectSubpageHeader, useProject } from '@features/projects'
import { ProjectTrash } from '@features/trash'
import styles from './project-trash-page.module.css'

export function ProjectTrashPage() {
  const { t } = useTranslation()

  const { key } = useProject()

  return (
    <div className={styles.page}>
      <ProjectSubpageHeader title={t('trash.title')} />
      <ProjectTrash projectKey={key} />
    </div>
  )
}
