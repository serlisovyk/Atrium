import js from '@eslint/js'
import { defineConfig, globalIgnores } from 'eslint/config'
import prettier from 'eslint-config-prettier'
import perfectionist from 'eslint-plugin-perfectionist'
import reactHooks from 'eslint-plugin-react-hooks'
import globals from 'globals'
import tseslint from 'typescript-eslint'

const TS_FILES = '**/*.{ts,tsx,mts}'
const TEST_FILES = '**/*.spec.{ts,tsx}'
const API_FILES = 'apps/api/**/*.ts'
const WEB_FILES = '{apps/web,packages/ui}/**/*.{js,ts,tsx}'

const apiRoleGroup = (...roles) => ({
  groupName: `api-${roles.join('-')}`,
  elementNamePattern: `^\\./[^/]+\\.(${roles.join('|')})$`,
})

const apiImportGroups = [
  apiRoleGroup('module'),
  apiRoleGroup('controller'),
  { groupName: 'api-generated', elementNamePattern: '^\\./generated(/|$)' },
  apiRoleGroup('gateway'),
  apiRoleGroup('service'),
  apiRoleGroup('dto'),
  apiRoleGroup('decorator'),
  apiRoleGroup('guard'),
  apiRoleGroup('filter', 'middleware', 'exception'),
  apiRoleGroup('schema'),
  apiRoleGroup('swagger'),
  apiRoleGroup('config'),
  apiRoleGroup('constants'),
  apiRoleGroup('types'),
  apiRoleGroup('utils'),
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
    files: [API_FILES],
    rules: {
      '@typescript-eslint/no-extraneous-class': [
        'error',
        { allowWithDecorator: true },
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
  prettier,
  {
    rules: {
      curly: ['error', 'multi-line'],
    },
  },
])
