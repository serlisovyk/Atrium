import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier'
import jsxA11y from 'eslint-plugin-jsx-a11y-x'
import perfectionist from 'eslint-plugin-perfectionist'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const TS_FILES = '**/*.{ts,tsx,mts}'
const TEST_FILES = '**/*.spec.{ts,tsx}'
const API_FILES = 'apps/api/**/*.ts'
const API_MODULE_FILES = 'apps/api/src/modules/**/*.ts'
const REPOSITORY_FILES = '**/*.repository.ts'
const API_SOURCE_FILES = 'apps/api/src/**/*.ts'
const DEEP_RELATIVE_IMPORT = {
  group: ['../../../*'],
  message:
    'A relative import goes up at most two levels: use an alias (@modules/*, @common/*, @shared/*, @tests/*).',
}
const REALTIME_FILES = 'apps/api/src/modules/platform/realtime/**'
const EVENTS_FILES = 'apps/api/src/common/events/**'
const PLATFORM_MODULE_FILE = 'apps/api/src/modules/platform/platform.module.ts'
const API_TEST_MAX_LINES = 400
const API_SRC_MAX_LINES = 300
const API_SRC_MAX_LINES_FILES = [
  'apps/api/src/**/*.service.ts',
  'apps/api/src/**/*.utils.ts',
]
const WEB_FILES = '{apps/web,packages/ui}/**/*.{js,ts,tsx}'

const CLICK_HANDLERS = ['onClick', 'onMouseDown', 'onMouseUp', 'onKeyPress']
const SEARCH_OPTION_FILE =
  'apps/web/src/features/search/components/search-option/search-option.tsx'
const SIDEBAR_SHELL_FILE =
  'apps/web/src/app/layout/components/sidebar-shell/sidebar-shell.tsx'
const A11Y_OPTION_FILES = [
  SEARCH_OPTION_FILE,
  'apps/web/src/shared/forms/components/mention-suggestions/mention-suggestions.tsx',
  'packages/ui/src/components/combobox-field/combobox-field.tsx',
  'packages/ui/src/components/multi-select-field/multi-select-field.tsx',
]
const A11Y_ROVING_FOCUS_FILES = [
  'packages/ui/src/components/menu/menu.tsx',
  'packages/ui/src/components/segmented-switch/segmented-switch.tsx',
]
const A11Y_DELEGATED_CLICK_FILES = [
  SIDEBAR_SHELL_FILE,
  'apps/web/src/features/notifications/components/notification-bell/notification-bell.tsx',
]
const A11Y_EDIT_ON_DEMAND_FILES = [
  'apps/web/src/features/tasks/components/task-description/task-description.tsx',
]
const A11Y_DATE_TRIGGER_FILES = [
  'packages/ui/src/components/date-field/date-field.tsx',
]

const a11yBlocks = [
  {
    files: [WEB_FILES],
    extends: [jsxA11y.configs.recommended],
    settings: { 'jsx-a11y-x': { components: { Button: 'button' } } },
    rules: {
      'jsx-a11y-x/aria-role': ['error', { ignoreNonDOM: true }],
      'jsx-a11y-x/control-has-associated-label': [
        'error',
        {
          controlComponents: [
            '*',
            'ButtonLink',
            'Link',
            'MenuItem',
            'MenuItemRadio',
          ],
          ignoreElements: [
            'audio',
            'canvas',
            'embed',
            'input',
            'textarea',
            'tr',
            'td',
            'video',
          ],
          ignoreRoles: [
            'grid',
            'listbox',
            'menu',
            'menubar',
            'radiogroup',
            'row',
            'tablist',
            'toolbar',
            'tree',
            'treegrid',
          ],
          labelAttributes: ['text'],
          depth: 5,
        },
      ],
      'jsx-a11y-x/no-noninteractive-element-interactions': [
        'error',
        { handlers: CLICK_HANDLERS },
      ],
      'jsx-a11y-x/no-noninteractive-tabindex': [
        'error',
        { roles: ['tabpanel', 'region'] },
      ],
      'jsx-a11y-x/no-static-element-interactions': [
        'error',
        { handlers: CLICK_HANDLERS },
      ],
    },
  },
  {
    files: [...A11Y_OPTION_FILES, SIDEBAR_SHELL_FILE],
    rules: { 'jsx-a11y-x/click-events-have-key-events': 'off' },
  },
  {
    files: [SEARCH_OPTION_FILE],
    rules: { 'jsx-a11y-x/control-has-associated-label': 'off' },
  },
  {
    files: [SEARCH_OPTION_FILE, ...A11Y_ROVING_FOCUS_FILES],
    rules: { 'jsx-a11y-x/interactive-supports-focus': 'off' },
  },
  {
    files: A11Y_DELEGATED_CLICK_FILES,
    rules: { 'jsx-a11y-x/no-noninteractive-element-interactions': 'off' },
  },
  {
    files: A11Y_EDIT_ON_DEMAND_FILES,
    rules: { 'jsx-a11y-x/no-autofocus': 'off' },
  },
  {
    files: A11Y_DATE_TRIGGER_FILES,
    rules: { 'jsx-a11y-x/role-supports-aria-props': 'off' },
  },
]

const NO_INTERSECTION_WITH_LITERAL = {
  selector: 'TSIntersectionType > TSTypeLiteral',
  message: 'Use `interface X extends Y` instead of `Y & { … }`.',
}

const NO_INLINE_TYPE_LITERAL = {
  selector: 'TSTypeLiteral:not(TSIntersectionType > TSTypeLiteral)',
  message:
    'Name the object shape: an `interface` in a `*.types.ts`, never an inline object type.',
}

const NO_TYPE_DECLARATION_OUTSIDE_TYPES = {
  selector: ':matches(TSInterfaceDeclaration, TSTypeAliasDeclaration)',
  message: 'Declare an interface or a type in a `*.types.ts` file.',
}

const TOP_LEVEL = ':matches(Program, ExportNamedDeclaration)'

const NO_UPPER_CASE_CONSTANT_OUTSIDE_CONSTANTS = {
  selector: `${TOP_LEVEL} > VariableDeclaration > VariableDeclarator[id.name=/^[A-Z][A-Z0-9_]*$/][init.type!='Identifier']`,
  message: 'A named constant lives in a `*.constants.ts`.',
}

const NO_SCHEMA_OUTSIDE_SCHEMA_FILE = {
  selector: "CallExpression[callee.object.name='z']",
  message: 'A zod schema lives in a `*.schema.ts`, never built inline.',
}

const NO_TOP_LEVEL_FUNCTION = {
  selector: [
    `${TOP_LEVEL} > FunctionDeclaration`,
    `${TOP_LEVEL} > VariableDeclaration > VariableDeclarator[init.type=/^(Arrow)?FunctionExpression$/]`,
  ].join(', '),
  message:
    'A helper function lives in a `*.utils.ts`: this file holds its class only.',
}

const NO_PRISMA_CLIENT_OUTSIDE_REPOSITORY = {
  selector:
    "MemberExpression[property.name='db']:matches([object.name='prisma'], [object.property.name='prisma'])",
  message:
    'Query Prisma in a `*.repository.ts`: a service calls its repository, not `this.prisma.db`.',
}

const API_PATH_MESSAGE =
  'A path comes from `API_ROUTES`, a request goes through `api`.'

const NO_PAUSE_MESSAGE = 'A spec waits on state (vi.waitFor), never on a pause.'

const NO_TIMER_IN_SPEC = {
  selector: 'CallExpression[callee.name=/^(setTimeout|sleep)$/]',
  message: NO_PAUSE_MESSAGE,
}

const NO_TIMER_PROMISES_IN_SPEC = {
  selector: "ImportDeclaration[source.value='node:timers/promises']",
  message: NO_PAUSE_MESSAGE,
}

const NO_BARE_AS = {
  selector:
    "Identifier[name='as']:not(Property > Identifier.key, MemberExpression > Identifier.property, TSMethodSignature > Identifier.key, ImportSpecifier > Identifier, ExportSpecifier > Identifier)",
  message: 'Name the actor: actor, not as.',
}

const NO_TYPED_API_PATH = {
  selector:
    "Literal[value=/^\\/api\\/v1/]:not(CallExpression[callee.name='describe'] > Literal:first-child)",
  message: API_PATH_MESSAGE,
}

const NO_TYPED_API_PATH_TEMPLATE = {
  selector:
    "TemplateLiteral[quasis.0.value.raw=/^\\/api\\/v1/]:not(CallExpression[callee.name='describe'] > TemplateLiteral:first-child)",
  message: API_PATH_MESSAGE,
}

const NO_DIRECT_EVENT_EMIT = {
  selector:
    "CallExpression[callee.property.name=/^emit(Async)?$/][callee.object.property.name='eventEmitter']",
  message:
    'Send an internal event with `await emitBusEvent(this.eventEmitter, NAME, payload)`: the payload is checked against the event, the response waits for its listeners.',
}

const NO_RAW_ON_EVENT = {
  name: '@nestjs/event-emitter',
  importNames: ['OnEvent'],
  message:
    'Subscribe with `@OnBusEvent(NAME)` of `@common/events`: the handler is checked against the payload of the event and the bus catches its error.',
}

const DATA_PREFIXES =
  'select|count|exists|insert|update|upsert|delete|increment|lock'

const REPOSITORY_METHOD_NAME = {
  selector: `MethodDefinition[kind='method'][key.name!=/^(${DATA_PREFIXES})($|[A-Z])/]`,
  message: `A repository method speaks the language of data: it starts with one of ${DATA_PREFIXES.replaceAll('|', ', ')}.`,
}

const SERVICE_METHOD_NAME = {
  selector: `MethodDefinition[kind='method'][key.name=/^(${DATA_PREFIXES})($|[A-Z])/]`,
  message:
    'A service method speaks the language of the domain: never a repository prefix (use find, get, list, create, change, remove or a verb of the feature).',
}

const API_ROLES = [
  ['module'],
  ['controller'],
  ['gateway'],
  ['mcp'],
  ['service'],
  ['repository'],
  ['sql'],
  ['dto'],
  ['decorator'],
  ['guard'],
  ['filter', 'middleware', 'exception'],
  ['schema'],
  ['swagger'],
  ['tools'],
  ['utils'],
  ['config'],
  ['constants'],
  ['types'],
]
const PARENT_LEVELS = [4, 3, 2, 1]

const roleGroup = (groupName, path, roles) => ({
  groupName: `${groupName}-${roles.join('-')}`,
  elementNamePattern: String.raw`^${path}[^/]+\.(${roles.join('|')})$`,
})

const parentPath = (level) => String.raw`(\.\./){${level}}(?!\.)(?:[^/]+/)*`

const parentGroups = PARENT_LEVELS.flatMap((level) => [
  ...API_ROLES.map((roles) =>
    roleGroup(`api-parent${level}`, parentPath(level), roles),
  ),
  {
    groupName: `api-parent${level}-other`,
    elementNamePattern: String.raw`^(\.\./){${level}}(?!\.)`,
  },
])

const generatedGroup = {
  groupName: 'api-generated',
  elementNamePattern: String.raw`^\./generated(/|$)`,
}

const [moduleGroup, controllerGroup, ...otherSiblingGroups] = API_ROLES.map(
  (roles) => roleGroup('api-sibling', String.raw`\./`, roles),
)

const apiImportGroups = [
  ...parentGroups,
  moduleGroup,
  controllerGroup,
  generatedGroup,
  ...otherSiblingGroups,
]

const TYPES_FILES = '**/*.{types,d}.ts'
const CLASS_FILES = '**/*.{service,controller,guard}.ts'
const SERVICE_FILES = '**/*.service.ts'
const SCHEMA_FILES = '**/*.schema.ts'
const CONSTANT_HOLDER_FILES = '**/*.{constants,swagger,tools,sql,config,content}.ts'

const apiBase = [NO_INTERSECTION_WITH_LITERAL]
const apiSource = [...apiBase, NO_DIRECT_EVENT_EMIT]
const apiShaped = [...apiSource, NO_INLINE_TYPE_LITERAL]
const apiDeclared = [...apiShaped, NO_TYPE_DECLARATION_OUTSIDE_TYPES]
const apiSchema = [...apiDeclared, NO_UPPER_CASE_CONSTANT_OUTSIDE_CONSTANTS]
const apiNoConstants = [
  ...apiDeclared,
  NO_UPPER_CASE_CONSTANT_OUTSIDE_CONSTANTS,
  NO_SCHEMA_OUTSIDE_SCHEMA_FILE,
]
const apiClass = [...apiNoConstants, NO_TOP_LEVEL_FUNCTION]
const apiRepository = [...apiClass, REPOSITORY_METHOD_NAME]
const apiService = [...apiClass, SERVICE_METHOD_NAME]

const API_TEST_SYNTAX = [
  ...apiBase,
  NO_TYPED_API_PATH,
  NO_TYPED_API_PATH_TEMPLATE,
  NO_BARE_AS,
]

const syntaxRules = (selectors) => ({
  'no-restricted-syntax': ['error', ...selectors],
})

const sourceBlock = (pattern, ignores, selectors) => ({
  files: [[API_SOURCE_FILES, pattern]],
  ignores,
  rules: syntaxRules(selectors),
})

const moduleBlock = (pattern, ignores, selectors) => ({
  files: [[API_MODULE_FILES, pattern]],
  ignores,
  rules: syntaxRules([...selectors, NO_PRISMA_CLIENT_OUTSIDE_REPOSITORY]),
})

const SPECIAL_FILES = [
  TYPES_FILES,
  SCHEMA_FILES,
  CONSTANT_HOLDER_FILES,
  REPOSITORY_FILES,
  CLASS_FILES,
]

const apiSyntaxBlocks = [
  { files: [API_FILES], rules: syntaxRules(apiBase) },
  sourceBlock('**/*.ts', SPECIAL_FILES, apiNoConstants),
  moduleBlock('**/*.ts', SPECIAL_FILES, apiNoConstants),
  sourceBlock(TYPES_FILES, [], apiShaped),
  sourceBlock(SCHEMA_FILES, [], apiSchema),
  sourceBlock(CONSTANT_HOLDER_FILES, [], apiDeclared),
  sourceBlock(REPOSITORY_FILES, [], apiRepository),
  sourceBlock(CLASS_FILES, [SERVICE_FILES], apiClass),
  moduleBlock(CLASS_FILES, [SERVICE_FILES], apiClass),
  sourceBlock(SERVICE_FILES, [], apiService),
  moduleBlock(SERVICE_FILES, [], apiService),
]

export default defineConfig([
  globalIgnores([
    '.claude',
    '.superpowers',
    'node_modules',
    '**/dist',
    '**/coverage',
    '**/test-results',
    '**/playwright-report',
    '**/generated',
    '**/route-tree.gen.ts',
  ]),
  {
    files: ['**/*.{js,ts,tsx,mts}'],
    extends: [js.configs.recommended],
    languageOptions: { globals: globals.node },
  },
  {
    files: [WEB_FILES],
    extends: [reactHooks.configs.flat.recommended],
    languageOptions: { globals: globals.browser },
  },
  ...a11yBlocks,
  {
    files: [TS_FILES],
    extends: [
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/consistent-type-assertions': [
        'error',
        { assertionStyle: 'never' },
      ],
      '@typescript-eslint/ban-ts-comment': [
        'error',
        {
          'ts-expect-error': true,
          'ts-ignore': true,
          'ts-nocheck': true,
          'ts-check': false,
        },
      ],
      'no-restricted-syntax': ['error', NO_INTERSECTION_WITH_LITERAL],
      '@typescript-eslint/no-confusing-void-expression': [
        'error',
        { ignoreArrowShorthand: true },
      ],
      '@typescript-eslint/restrict-template-expressions': [
        'error',
        { allowNumber: true },
      ],
    },
  },
  {
    files: [WEB_FILES],
    rules: {
      '@typescript-eslint/only-throw-error': [
        'error',
        {
          allow: [
            { from: 'package', package: '@tanstack/router-core', name: 'Redirect' },
            {
              from: 'package',
              package: '@tanstack/router-core',
              name: 'NotFoundError',
            },
          ],
        },
      ],
    },
  },
  {
    files: [REALTIME_FILES, PLATFORM_MODULE_FILE],
    rules: {
      'no-restricted-imports': ['error', { paths: [NO_RAW_ON_EVENT] }],
    },
  },
  {
    files: [API_FILES],
    rules: {
      '@typescript-eslint/no-extraneous-class': [
        'error',
        { allowWithDecorator: true },
      ],
    },
  },
  ...apiSyntaxBlocks,
  {
    files: [API_FILES],
    rules: {
      'no-restricted-imports': ['error', { patterns: [DEEP_RELATIVE_IMPORT] }],
    },
  },
  {
    files: [API_SOURCE_FILES],
    ignores: [REALTIME_FILES, PLATFORM_MODULE_FILE, EVENTS_FILES],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [NO_RAW_ON_EVENT],
          patterns: [
            DEEP_RELATIVE_IMPORT,
            {
              group: ['@modules/platform/realtime', '@modules/platform/realtime/*'],
              message:
                'Only `modules/platform/realtime` sends socket events: emit an event on the bus and let a listener in `platform/realtime/listeners` call RealtimeService.',
            },
          ],
        },
      ],
    },
  },
  {
    files: [API_FILES],
    plugins: { perfectionist },
    rules: {
      'perfectionist/sort-imports': [
        'error',
        {
          type: 'natural',
          newlinesBetween: 0,
          customGroups: [
            { groupName: 'nestjs', elementNamePattern: '^@nestjs/' },
            { groupName: 'atrium', elementNamePattern: '^@atrium/' },
            { groupName: 'alias-app', elementNamePattern: '^@app/' },
            { groupName: 'alias-modules', elementNamePattern: '^@modules/' },
            { groupName: 'alias-common', elementNamePattern: '^@common/' },
            { groupName: 'alias-shared', elementNamePattern: '^@shared/' },
            { groupName: 'alias-scripts', elementNamePattern: '^@scripts/' },
            { groupName: 'alias-tests', elementNamePattern: '^@tests/' },
            ...apiImportGroups,
          ],
          groups: [
            'builtin',
            'nestjs',
            'external',
            'atrium',
            'alias-app',
            'alias-modules',
            'alias-common',
            'alias-shared',
            'alias-scripts',
            'alias-tests',
            'parent',
            ...apiImportGroups.map(({ groupName }) => groupName),
            ['sibling', 'index'],
            'unknown',
          ],
        },
      ],
    },
  },
  {
    files: [TEST_FILES],
    rules: {
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
    },
  },
  {
    files: ['apps/api/tests/**/*.ts'],
    ignores: ['apps/api/tests/support/http/api-routes.ts'],
    rules: {
      ...syntaxRules(API_TEST_SYNTAX),
      'id-length': ['error', { min: 2, exceptions: ['_'] }],
      'id-denylist': ['error', 'h', 'stored', 'found'],
    },
  },
  {
    files: ['apps/api/tests/**/*.spec.ts'],
    ignores: ['apps/api/tests/support/http/api-routes.ts'],
    rules: syntaxRules([
      ...API_TEST_SYNTAX,
      NO_TIMER_IN_SPEC,
      NO_TIMER_PROMISES_IN_SPEC,
    ]),
  },
  {
    files: ['apps/api/tests/**/*.ts'],
    rules: { 'max-lines': ['error', API_TEST_MAX_LINES] },
  },
  {
    files: API_SRC_MAX_LINES_FILES,
    rules: { 'max-lines': ['error', API_SRC_MAX_LINES] },
  },
  prettier,
  {
    rules: {
      curly: ['error', 'multi-line', 'consistent'],
    },
  },
])
