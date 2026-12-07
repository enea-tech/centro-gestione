import { readdirSync } from 'node:fs';
import js from '@eslint/js';
import globals from 'globals';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import tseslint from 'typescript-eslint';

// Ogni cartella dentro src/modules è un modulo.
const moduli = readdirSync('src/modules', { withFileTypes: true })
  .filter((voce) => voce.isDirectory())
  .map((voce) => voce.name);

// Confini: un modulo può usare un altro modulo SOLO tramite il suo api.ts.
const confiniModuli = moduli.map((modulo) => {
  const altri = moduli.filter((m) => m !== modulo).join('|');
  return {
    files: [`src/modules/${modulo}/**/*.{ts,tsx}`],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: `^@/modules/(?!${modulo}/)[^/]+/(?!api$).+`,
              message: 'Un modulo può importare da un altro modulo solo il suo api.ts.',
            },
            ...(altri
              ? [
                  {
                    regex: `^(\\.\\./)+(${altri})(/|$)`,
                    message: 'Per un altro modulo usa "@/modules/<nome>/api".',
                  },
                ]
              : []),
          ],
        },
      ],
    },
  };
});

export default tseslint.config(
  { ignores: ['dist', 'dev-dist', 'playwright-report', 'test-results', 'supabase'] },
  {
    extends: [js.configs.recommended, ...tseslint.configs.strict],
    files: ['**/*.{ts,tsx}'],
    languageOptions: { globals: globals.browser },
    plugins: { 'react-hooks': reactHooks, 'react-refresh': reactRefresh },
    rules: {
      ...reactHooks.configs.recommended.rules,
      'react-refresh/only-export-components': ['warn', { allowConstantExport: true }],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // Il nucleo conosce i moduli solo attraverso il registro.
    files: ['src/core/**/*.{ts,tsx}', 'src/ui/**/*.{ts,tsx}', 'src/lib/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              regex: '^@/modules/(?!registro$).+',
              message: 'Il nucleo usa i moduli solo tramite "@/modules/registro".',
            },
          ],
        },
      ],
    },
  },
  ...confiniModuli,
);
