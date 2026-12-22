import { expect, it } from 'vitest'
import { router } from '@/router'

it('路由名称和主路径唯一', () => {
  const routes = router.getRoutes().filter((route) => !route.aliasOf)
  const names = routes.flatMap((route) => (route.name ? [route.name] : []))
  expect(new Set(names).size).toBe(names.length)
  expect(new Set(routes.map((route) => route.path)).size).toBe(routes.length)
})
