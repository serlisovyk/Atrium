import { Building2 } from 'lucide-react'
import { useId } from 'react'
import { useTranslation } from 'react-i18next'
import { FILE_PURPOSE } from '@atrium/shared'
import { Avatar, ICON_STROKE_WIDTH } from '@atrium/ui'
import { PicturePlaceholder, PictureSettings } from '@shared/upload'
import { useWorkspace } from '../../hooks'
import {
  useRemoveWorkspaceIconMutation,
  useSetWorkspaceIconMutation,
} from '../../queries'
import styles from './workspace-icon-section.module.css'

export function WorkspaceIconSection() {
  const { t } = useTranslation()

  const headingId = useId()

  const { id, name, slug, iconUrl } = useWorkspace()

  const save = useSetWorkspaceIconMutation(slug)
  const removal = useRemoveWorkspaceIconMutation(slug)

  const target = { purpose: FILE_PURPOSE.WORKSPACE_ICON, slug }
  const texts = {
    changeLabel: t('upload.icon.changeLabel'),
    removeLabel: t('upload.icon.removeLabel'),
    removeTitle: t('upload.icon.removeTitle'),
    removeDescription: t('workspaces.icon.removeDescription'),
  }

  return (
    <section aria-labelledby={headingId} className={styles.section}>
      <h2 id={headingId} className={styles.title}>
        {t('upload.icon.title')}
      </h2>
      <PictureSettings
        target={target}
        picture={
          iconUrl ? (
            <Avatar id={id} name={name} src={iconUrl} shape="square" size="lg" />
          ) : (
            <PicturePlaceholder>
              <Building2 strokeWidth={ICON_STROKE_WIDTH} aria-hidden="true" />
            </PicturePlaceholder>
          )
        }
        hasPicture={iconUrl !== null}
        canChange
        texts={texts}
        save={save}
        removal={removal}
      />
    </section>
  )
}
