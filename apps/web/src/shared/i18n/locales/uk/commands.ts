export const commands = {
  newTask: {
    title: 'Створити задачу',
    keywords: 'нова додати задача task new add create',
  },
  goProject: {
    title: 'Перейти до проєкту…',
    keywords: 'проєкт проект відкрити project open go',
  },
  goWorkspace: {
    title: 'Перейти до простору…',
    keywords: 'простір перемкнути workspace switch go',
  },
  myTasks: { title: 'Мої задачі', keywords: 'мої призначені mine assigned tasks' },
  workspaceSettings: {
    title: 'Налаштування простору',
    keywords: 'налаштування параметри settings options workspace',
  },
  account: {
    title: 'Акаунт',
    keywords: 'профіль пароль безпека profile password security',
  },
  theme: {
    title: 'Змінити тему',
    keywords: 'тема світла темна оформлення вигляд theme dark light appearance',
  },
  language: {
    title: 'Змінити мову',
    keywords: 'мова українська англійська language english ukrainian',
  },
  signOut: {
    title: 'Вийти',
    keywords: 'вихід вилогінитись logout log out sign out exit',
  },
} as const
