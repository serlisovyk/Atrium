import { useState } from 'react'
import { FileDropZone } from '@atrium/ui'
import {
  SHOWCASE_FILE_ACCEPT,
  SHOWCASE_FILE_MAX_SIZE,
  SHOWCASE_UPLOAD_PROGRESS,
} from '../../constants'
import { useShowcaseSamples } from '../../hooks'
import { ShowcaseExample } from '../showcase-example'
import styles from './file-drop-zone-section.module.css'

export function FileDropZoneSection() {
  const samples = useShowcaseSamples()

  const [fileName, setFileName] = useState('')

  const labels = {
    wrongType: samples.wrongFileType,
    tooLarge: samples.fileTooLarge,
    progress: samples.uploading,
  }

  const zoneProps = {
    label: samples.chooseFile,
    description: samples.fileLimits,
    labels,
    accept: SHOWCASE_FILE_ACCEPT,
    maxSize: SHOWCASE_FILE_MAX_SIZE,
    className: styles.zone,
  }

  return (
    <>
      <ShowcaseExample title="Default, a good file is handed out, a PDF or a big one is rejected">
        <FileDropZone {...zoneProps} onFile={(file) => setFileName(file.name)} />
        {fileName && <p>{fileName}</p>}
      </ShowcaseExample>
      <ShowcaseExample title="Uploading, with progress">
        <FileDropZone
          {...zoneProps}
          progress={SHOWCASE_UPLOAD_PROGRESS}
          onFile={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="With an error from outside">
        <FileDropZone
          {...zoneProps}
          error={samples.uploadFailed}
          onFile={() => undefined}
        />
      </ShowcaseExample>
      <ShowcaseExample title="Disabled">
        <FileDropZone {...zoneProps} disabled onFile={() => undefined} />
      </ShowcaseExample>
      <ShowcaseExample title="Long text">
        <FileDropZone
          {...zoneProps}
          label={samples.longText}
          description={samples.longWord}
          onFile={() => undefined}
        />
      </ShowcaseExample>
    </>
  )
}
