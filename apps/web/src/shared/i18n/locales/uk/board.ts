export const board = {
  label: 'Дошка задач',
  add: 'Додати задачу: {{status}}',
  fromTemplate: 'З шаблону…',
  empty: 'Немає задач',
  moveError: 'Не вдалося перемістити задачу. {{reason}}',
  moveColumnError: 'Не вдалося перемістити колонку. {{reason}}',
  sprint: {
    scope: 'Область дошки',
    current: 'Спринт {{number}}',
    all: 'Весь проєкт',
    points: '{{done}} / {{total}} поінтів',
    active: 'Активний',
    daysLeft_one: 'ще {{count}} день',
    daysLeft_few: 'ще {{count}} дні',
    daysLeft_many: 'ще {{count}} днів',
    daysLeft_other: 'ще {{count}} дня',
    lastDay: 'останній день',
    overdue: 'прострочено на {{count}} дн.',
    none: 'Немає активного спринту. Почніть його в беклозі',
    toBacklog: 'До беклогу',
    loadError: 'Не вдалося завантажити спринт',
  },
  drag: {
    instructions:
      'Щоб узяти, натисніть пробіл. Стрілки переміщують, пробіл кладе на місце, Escape скасовує.',
    pickedUp: 'Взято «{{title}}».',
    over: '«{{title}}» над «{{target}}».',
    dropped:
      '«{{title}}» покладено: колонка «{{status}}», позиція {{position}} з {{total}}.',
    droppedColumn:
      'Колонку «{{title}}» покладено: позиція {{position}} з {{total}}.',
    cancelled: 'Переміщення «{{title}}» скасовано.',
  },
  card: {
    subtask: 'Підзадача',
    subtaskOf: 'Підзадача {{key}}',
    progress: '{{done}}/{{total}}',
    overdue: 'прострочено',
    points: 'Поінти:',
    labels: 'Мітки',
    moreLabels: '+{{count}}',
  },
} as const
