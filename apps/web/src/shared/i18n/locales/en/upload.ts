import type { LocaleShape } from '../../types'
import type { upload as ukUpload } from '../uk/upload'

export const upload = {
  progress: 'Uploading the file',
  cancel: 'Cancel',
  textPicture: {
    placeholder: 'Uploading {{name}}…',
    uploading: 'Uploading pictures…',
    fallbackName: 'Picture',
  },
  picture: {
    change: 'Change',
    remove: 'Remove',
    drop: 'Choose a picture or drop it here',
    limits: 'PNG, JPEG or WebP, up to {{size}} MB',
  },
  icon: {
    title: 'Icon',
    changeLabel: 'Change the icon',
    removeLabel: 'Remove the icon',
    removeTitle: 'Remove the icon?',
  },
  errors: {
    type: 'This type of file does not fit',
    size: 'The file is too large: up to {{size}} MB',
    invalid: 'The file is empty or its name is not valid',
    network: 'No connection to the server. Check the network and try again',
    storage: 'The storage refused the file. Try again',
  },
} as const satisfies LocaleShape<typeof ukUpload>
