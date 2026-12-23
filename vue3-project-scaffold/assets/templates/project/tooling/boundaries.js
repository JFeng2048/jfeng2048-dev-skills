import { dirname, relative, resolve } from 'node:path'

// Resolve local paths too, so a relative import cannot bypass an alias rule.
export const boundaries = {
  meta: { type: 'problem', schema: [] },
  create(context) {
    const local = (path) => relative(context.cwd, path).replaceAll('\\', '/')
    const file = local(context.filename)
    const api = file.startsWith('src/api/')
    const http = file.startsWith('src/http/')
    const store = file.startsWith('src/stores/')
    const contract = api && /\/types(?:\/[^/]+)?\.ts$/.test(file)
    const report = (node, message) => context.report({ node, message })

    function check(node) {
      const name = node.source?.value
      if (typeof name !== 'string') return
      const source = name.startsWith('.')
        ? local(resolve(dirname(context.filename), name))
        : name.replace(/^@\//, 'src/').replace(/^\//, '')
      const path = source.split(/[?#]/)[0]
      if (/^(mock|tests)(\/|$)/.test(path)) report(node, '应用代码不能依赖模拟实现或测试夹具。')
      if (!http && /^axios(\/|$)/.test(path)) report(node, 'Axios 只在 src/http 内使用。')
      if (!api && !http && /^src\/http(\/|$)/.test(path))
        report(node, '通过业务 API 入口访问服务。')
      if (
        (api || http) &&
        /^src\/(stores|views|components|features|layouts|router)(\/|$)/.test(path)
      )
        report(node, 'HTTP 与 API 不依赖业务状态或界面。')
      if (http && path.startsWith('src/api/')) report(node, 'HTTP 不反向依赖业务 API。')
      if (store && /^src\/(views|components|layouts|features)(\/|$)/.test(path))
        report(node, 'Store 不依赖界面或页面私有逻辑。')
      const module = path.match(/^(src\/(?:api|stores)\/[^/]+)\/(.+)$/)
      if (module && !file.startsWith(module[1] + '/') && !/^index(?:\.ts)?$/.test(module[2]))
        report(node, '跨模块只通过 index.ts 导入函数和类型。')
    }

    return {
      Program(node) {
        if (contract) {
          for (const statement of node.body) {
            const declaration = statement.declaration ?? statement
            if (['TSTypeAliasDeclaration', 'TSInterfaceDeclaration'].includes(declaration.type))
              continue
            if (statement.importKind === 'type' || statement.exportKind === 'type') continue
            report(statement, 'API types.ts 只存放类型定义和类型导入导出。')
          }
        }
        if (api && /^src\/api\/[^/]+\/index\.ts$/.test(file)) {
          const exposesTypes = node.body.some(
            (item) =>
              item.exportKind === 'type' || item.specifiers?.some((s) => s.exportKind === 'type'),
          )
          if (!exposesTypes) report(node, 'API 入口需通过 export type 暴露契约。')
        }
      },
      ImportDeclaration: check,
      ExportNamedDeclaration: check,
      ExportAllDeclaration: check,
      ImportExpression: check,
      MemberExpression(node) {
        if (node.object.type !== 'MemberExpression') return
        const env = node.object
        if (
          env.object.type === 'MetaProperty' &&
          env.property.name === 'env' &&
          /^(VITE_)?MOCK_/.test(node.property.name ?? node.property.value)
        )
          report(node, '应用代码不能根据模拟配置改变行为。')
      },
    }
  },
}
