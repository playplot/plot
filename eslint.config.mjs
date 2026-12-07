import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import hooks from 'eslint-plugin-react-hooks';

export default tseslint.config(
  // The legacy vanilla files stay untouched until the cut-over deletes them.
  {
    ignores: ['*.js', '**/dist/**', '**/node_modules/**', 'podcli-clips/**', 'playwright-report/**', 'test-results/**'],
  },
  js.configs.recommended,
  ...tseslint.configs.recommended,
  {
    files: ['apps/web/**/*.{ts,tsx}'],
    plugins: { 'react-hooks': hooks },
    rules: {
      ...hooks.configs.recommended.rules,
      // The engine changes the world in place and commit() redraws; these React Compiler rules assume immutable state.
      'react-hooks/immutability': 'off',
      'react-hooks/globals': 'off',
    },
  },
  { rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }] } },
);
