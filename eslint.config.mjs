import angular from 'angular-eslint';
import { defineConfig } from 'eslint/config';
import tseslint from 'typescript-eslint';

/**
 * Rules for the source of the Angular UI and Mobile packages.
 *
 * `eslint-suppressions.json` holds the known exceptions, counted per file:
 * public output names that cannot change without a breaking release, `any` in
 * older public types, and lists whose options take their focus from
 * `aria-activedescendant`. A new finding fails, and so does an exception that
 * is no longer needed (`eslint --prune-suppressions`).
 */
export default defineConfig(
  {
    files: ['packages/{ui,mobile}/src/**/*.ts'],
    extends: [...tseslint.configs.recommended, ...angular.configs.tsRecommended],
    linterOptions: { reportUnusedDisableDirectives: 'error' },
    rules: {
      '@typescript-eslint/no-unused-vars': [
        'error',
        { argsIgnorePattern: '^_' },
      ],
    },
  },
  {
    // Stories build some templates from strings; axe checks them instead.
    files: ['packages/ui/src/**/*.ts'],
    ignores: ['**/*.stories.ts'],
    processor: angular.processInlineTemplates,
  },
  {
    files: ['packages/ui/src/**/*.html'],
    extends: [
      ...angular.configs.templateRecommended,
      ...angular.configs.templateAccessibility,
    ],
  },
);
