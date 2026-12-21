export const accessTokens = {
  title: 'Токени доступу',
  intro:
    'Персональний токен підключає ШІ-клієнт (Claude Desktop, Claude Code, Cursor) до вашого акаунта. Він працює лише на MCP-адресі й ніколи не дає більше, ніж ваша роль.',
  list: {
    title: 'Токени',
    loading: 'Завантаження токенів',
    loadError: 'Не вдалося завантажити токени',
    empty: {
      title: 'Токенів поки немає',
      description: 'Створіть токен, щоб підключити ШІ-клієнт до Atrium.',
    },
  },
  row: {
    prefix: 'Початок токена',
    noExpiry: 'Без строку',
    expiresAt: 'Діє до {{date}}',
    expiredAt: 'Прострочено {{date}}',
    lastUsed: 'Востаннє використано {{date}}',
    neverUsed: 'Не використовувався',
    revoked: 'Відкликано',
    expired: 'Прострочений',
  },
  scopes: {
    accountRead: 'Акаунт · читання',
    accountWrite: 'Акаунт · запис',
    workspacesRead: 'Простори · читання',
    workspacesWrite: 'Простори · запис',
    membersRead: 'Учасники · читання',
    membersWrite: 'Учасники · запис',
    projectsRead: 'Проєкти · читання',
    projectsWrite: 'Проєкти · запис',
    tasksRead: 'Задачі · читання',
    tasksWrite: 'Задачі · запис',
  },
  create: {
    label: 'Створити токен',
    title: 'Новий токен',
    submit: 'Створити',
  },
  fields: {
    name: 'Назва',
    scopes: 'Доступ (запис включає читання)',
    expiry: 'Термін дії',
    expiresOn: 'Дата завершення',
  },
  options: {
    account: 'Акаунт',
    workspaces: 'Простори',
    members: 'Учасники',
    projects: 'Проєкти',
    tasks: 'Задачі',
    read: 'Читання',
    write: 'Запис',
    expiryNone: 'Без строку',
    expiryDays30: '30 днів',
    expiryDays90: '90 днів',
    expiryCustom: 'Своя дата',
  },
  secret: {
    label: 'Ваш токен',
    warning:
      'Токен показано лише раз. Скопіюйте його зараз: пізніше його не буде видно.',
    copy: 'Копіювати',
    copied: 'Скопійовано',
    copyError: 'Не вдалося скопіювати. Виділіть токен і скопіюйте вручну',
    done: 'Готово',
  },
  revoke: {
    action: 'Відкликати токен {{name}}',
    title: 'Відкликати токен?',
    description:
      'Токен «{{name}}» перестане працювати одразу. Цю дію не можна скасувати.',
    confirm: 'Відкликати',
    error: 'Не вдалося відкликати токен',
  },
  guide: {
    title: 'Підключення',
    description:
      'Вкажіть адресу MCP-сервера й токен у налаштуваннях ШІ-клієнта: токен іде в заголовку Authorization.',
    address: 'Адреса MCP-сервера',
    config: 'Приклад конфігурації для Claude Desktop і Claude Code',
  },
} as const
