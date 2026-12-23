export const upload = {
  progress: 'Завантаження файлу',
  cancel: 'Скасувати',
  textPicture: {
    placeholder: 'Завантаження {{name}}…',
    uploading: 'Завантажуються картинки…',
    fallbackName: 'Зображення',
  },
  picture: {
    change: 'Змінити',
    remove: 'Прибрати',
    drop: 'Виберіть картинку або перетягніть її сюди',
    limits: 'PNG, JPEG або WebP, до {{size}} МБ',
  },
  icon: {
    title: 'Іконка',
    changeLabel: 'Змінити іконку',
    removeLabel: 'Прибрати іконку',
    removeTitle: 'Прибрати іконку?',
  },
  errors: {
    type: 'Цей тип файлу не підходить',
    size: 'Файл завеликий: можна до {{size}} МБ',
    invalid: 'Файл порожній або має некоректну назву',
    network: 'Немає зв’язку з сервером. Перевірте мережу й спробуйте ще раз',
    storage: 'Сховище не прийняло файл. Спробуйте ще раз',
  },
} as const
