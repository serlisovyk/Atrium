import type { PictureSettingsProps } from '../../types'
import { PictureControls } from '../picture-controls'
import styles from './picture-settings.module.css'

export function PictureSettings(props: PictureSettingsProps) {
  const { target, picture, details, hasPicture, canChange, texts, save, removal } =
    props

  return (
    <div className={styles.settings}>
      <div className={styles.identity}>
        {picture}
        {details}
      </div>
      {canChange && (
        <PictureControls
          target={target}
          hasPicture={hasPicture}
          texts={texts}
          save={save}
          removal={removal}
        />
      )}
    </div>
  )
}
