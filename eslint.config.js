import js from '@eslint/js'
import pluginVue from 'eslint-plugin-vue'
import { withVueTs, vueTsConfigs } from '@vue/eslint-config-typescript'
import prettierConfig from 'eslint-config-prettier/flat'
import globals from 'globals'

export default withVueTs(
  { ignores: ['**/dist/**', '**/coverage/**'] },
  js.configs.recommended,
  pluginVue.configs['flat/recommended'],
  vueTsConfigs.recommended,
  {
    files: ['src/**/*.{ts,vue}'],
    languageOptions: { globals: globals.browser },
    rules: { '@typescript-eslint/no-explicit-any': 'error' }
  },
  {
    // Направление зависимостей: domain ← application ← (infrastructure, stores, компоненты).
    // Домен и сценарии — обычный TypeScript: без Vue/Pinia, DOM и хранилища.
    files: ['src/domain/**/*.ts', 'src/application/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                'vue',
                'vue-router',
                'pinia',
                'pinia-plugin-persistedstate',
                '**/*.vue'
              ],
              message: 'Слои domain и application не зависят от фреймворка.'
            },
            {
              group: [
                '**/stores/**',
                '**/components/**',
                '**/pages/**',
                '**/composables/**',
                '**/router/**',
                '**/infrastructure/**',
                '**/setup/**'
              ],
              message:
                'domain и application не импортируют интерфейс, хранилища и инфраструктуру.'
            }
          ]
        }
      ],
      'no-restricted-globals': [
        'error',
        ...[
          'window',
          'document',
          'localStorage',
          'sessionStorage',
          'navigator',
          'location',
          'history',
          'fetch'
        ].map((name) => ({
          name,
          message: 'domain и application не обращаются к браузерным API.'
        }))
      ]
    }
  },
  {
    // Домен не знает о сценариях
    files: ['src/domain/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['**/application/**'],
              message: 'domain не зависит от application.'
            },
            {
              group: ['vue', 'vue-router', 'pinia', '**/*.vue', '**/stores/**'],
              message: 'domain не зависит от фреймворка и интерфейса.'
            }
          ]
        }
      ]
    }
  },
  {
    // Адаптеры хранения не зависят от интерфейса
    files: ['src/infrastructure/**/*.ts'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['vue', 'vue-router', 'pinia', '**/*.vue'],
              message: 'Адаптеры хранения не зависят от фреймворка.'
            },
            {
              group: [
                '**/stores/**',
                '**/components/**',
                '**/pages/**',
                '**/composables/**',
                '**/setup/**'
              ],
              message: 'Адаптеры хранения не импортируют интерфейс и сборку.'
            }
          ]
        }
      ]
    }
  },
  {
    files: ['vite.config.ts'],
    languageOptions: { globals: globals.node }
  },
  prettierConfig
)
