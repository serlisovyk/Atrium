export default {
  extends: ['stylelint-config-standard'],
  ignoreFiles: [
    '**/dist/**',
    '**/coverage/**',
    '**/node_modules/**',
    '.claude/**',
    '.superpowers/**',
  ],
  rules: {
    'custom-property-empty-line-before': null,
    'selector-class-pattern': [
      '^[a-z][a-zA-Z0-9]*$',
      { message: 'Expected class selector to be camelCase' },
    ],
    'selector-pseudo-class-no-unknown': [
      true,
      { ignorePseudoClasses: ['global', 'local'] },
    ],
  },
}
