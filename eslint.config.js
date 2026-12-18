const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  ...expoConfig,
  {
    ignores: [
      'dist/**',
      'dist-*/**',
      '.expo/**',
      'node_modules/**',
      'assets/**',
      'public/**',
      'content/**',
      'tests/artifacts/**',
      'playwright-report/**',
      'test-results/**',
      'src/data/songs.ts',
    ],
  },
  {
    files: [
      'scripts/**/*.{js,mjs,cjs}',
      'tests/**/*.{js,mjs,cjs}',
      '*.config.{js,mjs,cjs,ts}',
      'playwright.config.ts',
    ],
    languageOptions: {
      globals: {
        Buffer: 'readonly',
        process: 'readonly',
        __dirname: 'readonly',
        __filename: 'readonly',
        module: 'writable',
        require: 'readonly',
        exports: 'writable',
        setTimeout: 'readonly',
        clearTimeout: 'readonly',
        setInterval: 'readonly',
        clearInterval: 'readonly',
        URL: 'readonly',
        URLSearchParams: 'readonly',
        fetch: 'readonly',
        AbortController: 'readonly',
        structuredClone: 'readonly',
      },
    },
  },
  {
    files: ['scripts/pwa/sw-template.js'],
    languageOptions: {
      globals: {
        __PRECACHE_URLS__: 'readonly',
      },
    },
  },
]);
