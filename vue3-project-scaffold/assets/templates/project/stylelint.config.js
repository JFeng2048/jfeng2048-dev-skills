export default {
  extends: ['stylelint-config-standard-scss'],
  rules: {
    'max-nesting-depth': 3,
    'selector-max-id': 0,
    'color-no-hex': true,
  },
  overrides: [
    { files: ['**/tokens/**/*.scss', '**/themes/**/*.scss'], rules: { 'color-no-hex': null } },
  ],
}
