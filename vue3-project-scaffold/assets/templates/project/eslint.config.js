import ts from 'typescript-eslint'
import vue from 'eslint-plugin-vue'
import vueParser from 'vue-eslint-parser'
import prettier from 'eslint-config-prettier'
import { boundaries } from './tooling/boundaries.js'

// Inspect all style blocks, including blocks after the first one.
const externalStyles = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    return {
      Program() {
        const doc = context.sourceCode.parserServices.getDocumentFragment()
        for (const block of doc.children) {
          if (block.type !== 'VElement' || block.name !== 'style') continue
          const attrs = block.startTag.attributes
          const src = attrs.find((a) => !a.directive && a.key.name === 'src')?.value?.value
          const hasBody = block.children.some((n) => n.type !== 'VText' || n.value.trim())
          if (!/^@\/assets\/style\/(?:[\w-]+\/)*[\w-]+\.scss$/u.test(src) || hasBody) {
            context.report({
              node: block.startTag,
              message: '组件样式应通过 src 引用 @/assets/style/ 下的 SCSS，禁止内嵌样式正文。',
            })
          }
        }
      },
    }
  },
}

const lines = (max) => ['warn', { max, skipBlankLines: true, skipComments: true }]
const fixtureImports = {
  group: ['**/mock', '**/mock/**', '**/tests/testdata/**'],
  message: '业务代码只调用 API。原型数据由独立 Mock 入口提供，测试数据由测试加载。',
}
export default [
  {
    ignores: ['dist/**', 'dist-test/**', 'coverage/**', 'playwright-report/**', 'test-results/**'],
  },
  ...ts.configs.recommended,
  ...vue.configs['flat/recommended'],
  {
    files: ['src/**/*.{ts,vue}'],
    plugins: { layers: { rules: { boundaries } } },
    rules: {
      'layers/boundaries': 'error',
      'max-lines': lines(200),
      'no-restricted-imports': ['error', { patterns: [fixtureImports] }],
    },
  },
  {
    files: ['**/*.vue'],
    languageOptions: { parser: vueParser, parserOptions: { parser: ts.parser } },
    plugins: { project: { rules: { 'external-styles': externalStyles } } },
    rules: {
      'project/external-styles': 'error',
      'vue/no-static-inline-styles': 'error',
      'vue/no-restricted-html-elements': ['error', 'style'],
      'vue/component-api-style': ['error', ['script-setup']],
    },
  },
  {
    files: ['src/views/**/*View.vue', 'src/views/**/index.vue'],
    ignores: ['**/components/**'],
    rules: {
      'vue/no-restricted-syntax': [
        'error',
        {
          selector:
            'VElement[name="dialog"], VAttribute[directive=false][key.name="role"][value.value="dialog"]',
          message: '把独立弹窗提取到子组件，由 View 控制打开、关闭和数据传递。',
        },
      ],
    },
  },
  {
    files: ['src/components/**/*.{vue,ts}'],
    rules: {
      'max-lines': lines(150),
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            fixtureImports,
            {
              group: [
                '@/views/**',
                '@/features/**',
                '@/api/**',
                '@/stores/**',
                '**/stores/**',
                '@/http/**',
                '**/views/**',
                '**/features/**',
                '**/api/**',
                '**/http/**',
              ],
              message: '公共组件通过 props、事件或插槽与业务层协作。',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['src/stores/**/*.ts', 'src/api/**/*.ts'],
    rules: { 'max-lines': lines(150) },
  },
  {
    files: ['src/api/**/types.ts', 'src/api/**/types/**/*.ts'],
    rules: { 'max-lines': lines(200) },
  },
  prettier,
]
