# API 与 Pinia 分包

先按实际业务契约和状态所有权判断是否需要模块。没有网络请求不创建 API，页面局部状态不创建 Store。不要将示例中的实体、路径或字段带入目标应用。

## API

每个业务从 `src/api/<模块>/index.ts` 与 `src/api/<模块>/types.ts` 开始。先按 [契约规则](contracts.md) 确认路径、方法、参数位置、空值、分页、响应体及失败语义。可参考 [请求模板](../assets/patterns/api/module/index.ts.tmpl) 和 [类型模板](../assets/patterns/api/module/types.ts.tmpl)。

- `types.ts` 只放路径键、查询参数、请求体、响应 DTO 等类型和类型导入导出。创建和更新分别定义，保留 PATCH 的缺失、null 和零值。可选文件统一使用复数 types.ts。通用 HTTP 错误类型放 src/http/types.ts，确有多个业务共同使用且语义一致的类型才放 src/types/。
- `index.ts` 从 `@/http` 导入 http，封装调用、序列化、必要的结果转换，导出命名函数，用 `export type { ... } from './types'` 暴露所需契约。调用者只从 `@/api/<模块>` 导入。未登记的操作直接访问服务。不得把 AxiosResponse、请求适配器或来源标识暴露给 UI。
- 模板是集合读取、单键详情与 PATCH 的参考。将目录 module、{{module}} 换成实际包名，{{Entity}} 换成导出名，{{KEY_TYPE}}、{{QUERY_FIELDS}}、{{RESPONSE_FIELDS}}、{{UPDATE_FIELDS}} 和 {{COLLECTION_PATH}} 按契约填写。只保留真实需要的操作，按需添加创建、删除、上传等能力。直接数组和单键路径仅为示例，响应包、游标、复合键与业务错误必须按项目改写。路由参数按段编码。移除 .tmpl 后缀及全部占位符。
- 复杂模块在原包按操作拆分具名文件。请求文件接近 150 行、类型文件接近 200 行时复核职责。必要时拆到 types/ 的具名文件，由 types.ts 汇总公开类型，index.ts 仍是唯一外部入口。不要给每个小函数创建文件或建立全项目出口。
- [HTTP 基础设施](../assets/templates/project/src/http/) 统一配置 Axios 实例、语言、超时和错误分类。按契约在 API 层区分 HTTP 错误、业务错误和空结果。取消不提示失败，真实错误不回退。按需增加认证、刷新、追踪与错误映射，不在拦截器里弹出每个业务提示。

## Store

按共享状态的生命周期、更新权限与失效条件划分。登录态、当前身份、权限和偏好可能独立变化，按需分包。筛选草稿、单页列表、表单、弹窗、加载指示优先留在组件、路由或 Composable。不要给每个 API 镜像一个 Store。

| 位置 | 职责 |
| --- | --- |
| src/stores/<职责>/index.ts | 使用 Pinia Setup Store，创建本实例状态、组装操作和派生值，对外导出 useXxxStore |
| types.ts | 按需定义内部状态、联合类型与动作参数，直接复用 API 导出的 DTO |
| state.ts、getters.ts | 按需提取初始状态工厂、纯派生逻辑，禁止模块级共享可变 ref |
| actions.ts 或具名行为文件 | 按需提取操作，显式接收本实例的 ref 或依赖，只调用 API 公共入口 |
| persistence.ts | 按需保存明确允许的非敏感字段，具备版本、恢复和清理策略 |

- 小 Store 只写 index.ts。单文件接近 150 行时先识别能独立失效的状态并拆 Store，仍属同一职责才拆内部文件。文件行数是复核提示。不要仅为行数拆分或一开始创建全部文件。
- 跨模块只从 `@/stores/<职责>` 导入。内部模块不得反向导入本包入口。避免两个 Store 在 setup 互读或互相触发 action，跨模块编排优先交给业务 Composable。组件用 storeToRefs 解构响应式状态。不要复制契约或默认持久化整个 Store。
- 确有多页面共享当前对象的需求时，可适配 [入口](../assets/patterns/stores/module/index.ts.tmpl)、[内部类型](../assets/patterns/stores/module/types.ts.tmpl) 与 [操作](../assets/patterns/stores/module/actions.ts.tmpl)。与同主体 API 使用一致的模块路径和导出名。模板仅演示共享选择、取消过期请求与清理。没有共享需求时不生成。
- Pinia 实例间保持隔离。切换身份、退出、清空或销毁时取消在途读取并清除相应状态。非幂等提交单独防重。测试成功、失败、并发乱序、重置和权限失效，测试数据放 tests/testdata/。
