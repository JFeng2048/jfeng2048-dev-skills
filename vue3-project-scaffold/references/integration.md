# 接口、状态与路由

只有项目存在相应业务时才启用鉴权、全局 Store 或后端依赖。先读 Swagger/OpenAPI 的路径前缀、安全定义、分页与错误响应，解析引用、枚举、可空字段和时间/金额类型。生成或复用类型化客户端时隔离机器生成代码与手写适配。记录接口来源、更新方式和未确定的业务语义。

- src/http 集中创建 Axios 实例，使用公开环境变量设 baseURL，配置超时、请求取消、语言和错误分类。VITE_ 变量会进入客户端，禁止写入私钥、长期令牌。src/api/<业务>.ts 提供按操作命名的函数，映射后端字段到稳定视图类型。组件不拼 URL。可参考 [可选客户端](../assets/templates/optional/http/client.ts)，在需要时放入 src/http。
- 若后端为本仓库 Go API，分别处理 HTTP 状态与五位业务码。20000、20100 是常见成功值。列表读取 data.list 和 data.pagination，校验错误按 errors[].field 映射，保留 request_id。错误分支 data 可能为 null。后端返回已经翻译的 message 时直接作为文本显示。FastAPI 按实际 success/code/data/meta 或 detail 响应另建适配器，禁止硬编码跨项目唯一的成功条件。
- 登录失效按接口约定处理。只有可刷新的 401 才发起刷新，排除刷新和登录端点。多个请求共享同一 refresh Promise，完成后清除。每个请求最多重试一次，非幂等写操作仅在具备安全重试条件时重放。失败清理身份并回到登录入口，403 呈现权限信息。令牌状态与日志脱敏，路由守卫只负责用户体验，数据权限由服务端强制校验。
- 页面状态优先局部 ref 和 computed。跨页面用户、组织、主题等状态才提升到 Pinia。服务端列表以参数和请求状态为准。筛选与分页需可分享时将路由 query 作为提交条件的唯一来源，解析非法值，过滤变更重置页码，浏览器前进后退恢复查询。避免双向 watch 循环。
- 搜索输入维护草稿，防抖和提交区分。快速切换时 AbortController 取消旧请求，同时用请求标识防止旧结果或 finally 覆盖最新状态。按需将 [useLatestQuery](../assets/templates/optional/composables/useLatestQuery.ts) 放入 src/composables，将 [配套测试](../assets/templates/optional/tests/unit/latest-query.spec.ts) 放入 tests/unit。回调把 signal 传给实际 HTTP 客户端，只有幂等读取使用此方式。独立区分加载、空、失败可重试、提交锁和成功反馈。无真实接口时用明确的开发夹具或网络模拟，禁止在生产失败时悄悄回退到演示数据。
- 路由按页面动态导入，按需补充布局、认证、403 和 404。History 部署配置路径回退，子路径部署统一 Vite base 与 Router base。国际化按业务组织稳定键，语言切换同时更新文档 lang、标题和请求头。
