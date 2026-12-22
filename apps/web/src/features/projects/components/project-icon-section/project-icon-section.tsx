import { useTranslation } from 'react-i18next'
import { FILE_PURPOSE } from '@atrium/shared'
import { Avatar, Card } from '@atrium/ui'
import { PicturePlaceholder, PictureSettings } from '@shared/upload'
import { useWorkspace } from '@features/workspaces'
import { useProject } from '../../hooks'
import {
  useRemoveProjectIconMutation,
  useSetProjectIconMutation,
} from '../../queries'

export function ProjectIconSection() {
  const { t } = useTranslation()

  const { slug } = useWorkspace()

  const { id, key, name, iconUrl, archivedAt } = useProject()

  const save = useSetProjectIconMutation(slug, key)
  const removal = useRemoveProjectIconMutation(slug, key)

  const target = { purpose: FILE_PURPOSE.PROJECT_ICON, slug }
  const texts = {
    changeLabel: t('upload.icon.changeLabel'),
    removeLabel: t('upload.icon.removeLabel'),
    removeTitle: t('upload.icon.removeTitle'),
    removeDescription: t('projects.icon.removeDescription'),
  }

  return (
    <Card title={t('upload.icon.title')}>
      <PictureSettings
        target={target}
        picture={
          iconUrl ? (
            <Avatar id={id} name={name} src={iconUrl} shape="square" size="lg" />
          ) : (
            <PicturePlaceholder>{key}</PicturePlaceholder>
          )
        }
        hasPicture={iconUrl !== null}
        canChange={archivedAt === null}
        texts={texts}
        save={save}
        removal={removal}
      />
    </Card>
  )
}
