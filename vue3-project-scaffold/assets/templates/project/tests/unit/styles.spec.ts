import { expect, it } from 'vitest'

it('所有自有样式位于 src/assets/style/', () => {
  const files = Object.keys(import.meta.glob('/src/**/*.{css,scss,sass,less,styl,pcss}'))
  expect(files.filter((path) => !path.startsWith('/src/assets/style/'))).toEqual([])
})

it('组件样式文件不被多个组件重复引用', async () => {
  const { parse } = await import('vue/compiler-sfc')
  const components = import.meta.glob<string>('/src/**/*.vue', {
    query: '?raw',
    import: 'default',
  })
  const owners = new Map<string, string>()
  for (const [filename, read] of Object.entries(components)) {
    const { descriptor } = parse(await read(), { filename })
    for (const block of descriptor.styles) {
      if (!block.src) continue
      const previous = owners.get(block.src)
      expect(
        previous,
        `${filename} 与 ${previous} 重复引用 ${block.src}，请提取共享变量或 mixin`,
      ).toBeUndefined()
      owners.set(block.src, filename)
    }
  }
})
