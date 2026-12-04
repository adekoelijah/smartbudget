import js from '@eslint/js'
import globals from 'globals'
import react from 'eslint-plugin-react'
import reactHooks from 'eslint-plugin-react-hooks'
import reactRefresh from 'eslint-plugin-react-refresh'
import { defineConfig, globalIgnores } from 'eslint/config'

export default defineConfig([
  // BudgetVsActual.jsx is an unused, incomplete file listed in CODE_REVIEW.md
  // (L-01) for removal.
  globalIgnores(['dist', 'src/pages/dashboard/AnalyticsGrid/BudgetVsActual.jsx']),
  {
    files: ['**/*.{js,jsx}'],
    extends: [
      js.configs.recommended,
      reactHooks.configs.flat.recommended,
      reactRefresh.configs.vite,
    ],
    languageOptions: {
      ecmaVersion: 2020,
      globals: globals.browser,
      parserOptions: {
        ecmaVersion: 'latest',
        ecmaFeatures: { jsx: true },
        sourceType: 'module',
      },
    },
    plugins: { react },
    rules: {
      // Without this, names used only in JSX (<motion.div>, <Icon />) look unused.
      'react/jsx-uses-vars': 'error',
      // Existing fetch-on-mount and form-reset effects. Reported, not blocking,
      // until they are reworked one at a time (CODE_REVIEW.md L-04).
      'react-hooks/set-state-in-effect': 'warn',
      // Only affects hot reloading during development.
      'react-refresh/only-export-components': 'warn',
      'no-unused-vars': ['error', { varsIgnorePattern: '^[A-Z_]' }],
    },
  },
])
