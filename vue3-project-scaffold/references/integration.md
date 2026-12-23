# 接口、状态与路由

## 按操作决定数据来源

开发统一运行 `pnpm dev`，构建统一使用同一份接口清单。每次请求只选择一次数据源。只有明确登记的未接通操作走 Mock，其余请求直接走真实 API。允许同一页面、同一资源甚至同一路径上的不同方法分别接入。禁止通过环境、URL、localStorage 或组件开关切换全局来源。真实失败与模拟失败均按原结果处理，禁止换来源重试。

### 先完成页面

只要求界面时先实现布局、关键交互与占位状态，不发送尚未定义的请求。需要动态数据时按页面推导字段、标识、空值和操作，逐个核对后端状态。已实现的直接接入，未实现且需要演示的才写 Mock。无需模拟时跳过整个 mock/。

### 只登记未就绪的操作

- 在与 src 同级的 [mock/](../assets/templates/project/mock/) 中，按需组织 data 和 handlers。只在 [routes.ts](../assets/templates/project/mock/routes.ts) 注册待接通的处理器。键是大写 HTTP 方法、空格、相对于 VITE_API_BASE_URL 的路径。忽略查询串，查询参数由 handler 读取。客户端默认前缀 /api，若基地址为 https://example.test/gateway/v1，则 `GET /items` 对应该地址下的 /gateway/v1/items。其他源或前缀的请求不拦截。
- 所有 API 模块从 `@/http/client` 导入 createClient。[Vite 配置](../assets/templates/project/vite.config.ts) 在注册文件存在时引入 [浏览器适配](../assets/templates/project/mock/browserClient.ts)。命中后用 Axios fetch 适配器在浏览器内分发 Web Request 和 Response，响应标记 X-Data-Source: mock。未命中时保持原请求的 Axios 适配器、URL、参数和凭证。不要为同步调用添加第二套 API 函数。首次增加或移除整个 mock/ 后重启开发服务。
- 单个操作可直接登记 `routes.set('POST /items', handler)`。同一资源多个操作可用 `register(resource(options))`。显式给出 operations，list、detail、create、update、delete 分别对应集合 GET、详情 GET、集合 POST、详情 PATCH、详情 DELETE。禁止自动补齐 CRUD。精确路径优先，模板支持末段 {id}。存在同级固定路径时用 matchesID 限制合法标识，避免固定操作接通后被详情 Mock 误拦截。复合键和其他路径按契约扩展。
- [资源工厂](../assets/templates/project/mock/resource.ts) 按实际需要配置 path、key、seed、id、valid。仅创建和更新需要 write。按需用 query 过滤、稳定排序后计数和分页，用 respond 适配响应，allow 和 beforeDelete 模拟权限与约束。权限模拟不代替真实鉴权。写入只改变模拟存储。不要把模拟成功当作真实持久化，也不能为展示写后刷新而覆盖已接入的真实读取。
- 只用可公开的虚构或脱敏数据。测试夹具留在测试目录，禁止向模拟存储复制真实响应、凭证或个人信息。模拟处理器不依赖 Node、服务端变量和文件系统。参考 [资源测试](../assets/templates/project/mock/tests/resource.spec.ts) 与 [混合请求测试](../assets/templates/project/mock/tests/client.spec.ts)，不要复制测试业务到应用。

### 场景与原型交付

- 按需在 `.env.development.local` 设置 MOCK_SCENARIO（success、empty、slow、error）、MOCK_STORAGE（memory、session、local）和 MOCK_REVIEW（默认 false），修改后重启。构建需要相应选项时显式传入。场景、角色、延迟和重置仅作用于 Mock。memory 刷新重置，其他存储使用按项目、资源、结构版本隔离的 key，禁止清空无关数据。
- 评审面板依赖 src/main.ts 的 `@/App.vue` 入口，按需开启 /__design-system、角色与重置。仅在需要评审的交付中开启。评审刷新会重新挂载页面，禁止在挂载时自动触发真实写入。
- `pnpm build` 输出 dist/，`pnpm preview` 预览。部署到任意静态子目录可用 `pnpm build --base ./` 配合 Hash 路由。发布前列出真实服务和仍随包提供的模拟操作。完全离线的原型须覆盖全部演示调用，核对原生 fetch、其他客户端、WebSocket 和上报。若某接口已接通，不为离线演示重建该接口的 Mock，可按交付范围移除依赖该服务的演示动作。上传需遵循用户授权。

### 接入并清理

1. 按实际契约核对方法、路径、鉴权、分页、错误与字段，调整 src/api 的类型和转换。使用 VITE_API_BASE_URL 配置目标地址，跨域时按项目采用 CORS 或同源代理。保持 Vue 组件调用稳定。
2. 每个操作接入时在同一次改动中删除对应路由或 operations 条目、处理器、专属 seed、存储与无用引用。共享数据只保留尚未接通操作需要的部分，移除资源的最后一个操作时删除该资源登记。保留自动化测试用例。清理之前检查动态 ID 是否仍能匹配已接通操作。
3. 在授权环境验证真实请求目标、响应、失败分支、写后重查与其他模拟操作。无权写入或环境不可达时如实记为未验证，不能改回 Mock。按方法和路径更新联调记录，列明真实、Mock 以及待确认的行为。
4. 最后一个模拟操作移除时，删除 mock/、src/assets/style/review/、tests/e2e/review.spec.ts、专属配置和文档。Vite 在注册文件缺失时自动使用普通 HTTP 客户端。复测开发、构建与核心操作。

## 通用接口与状态

- src/http 集中创建 Axios 实例，使用公开环境变量设 baseURL，配置超时、请求取消、语言和错误分类。VITE_ 变量会进入客户端，禁止写入私钥、长期令牌。src/api/<业务>.ts 提供按操作命名的函数，映射后端字段到稳定视图类型。组件不拼 URL。参见 [HTTP 客户端](../assets/templates/project/src/http/client.ts)。
- 依据当前契约分别处理 HTTP、业务错误、空响应和分页。没有通用的成功码、字段名或响应包格式。真实客户端只暴露语义清晰的业务操作。若需要整理或比对文档，见 [接口契约](contracts.md)。
- 登录失效按接口约定处理。只有可刷新的 401 才发起刷新，排除刷新和登录端点。多个请求共享同一 refresh Promise，完成后清除。每个请求最多重试一次，非幂等写操作仅在具备安全重试条件时重放。失败清理身份并回到登录入口，403 呈现权限信息。令牌状态与日志脱敏，路由守卫只负责用户体验，数据权限由服务端强制校验。
- 页面状态优先局部 ref 和 computed。跨页面用户、组织、主题等状态才提升到 Pinia。服务端列表以参数和请求状态为准。筛选与分页需可分享时将路由 query 作为提交条件的唯一来源，解析非法值，过滤变更重置页码，浏览器前进后退恢复查询。避免双向 watch 循环。
- 搜索输入维护草稿，防抖和提交区分。快速切换时 AbortController 取消旧请求，同时用请求标识防止旧结果或 finally 覆盖最新状态。复用 [useLatestQuery](../assets/templates/project/src/composables/useLatestQuery.ts) 和 [配套测试](../assets/templates/project/tests/unit/latest-query.spec.ts)。回调把 signal 传给实际 HTTP 客户端，只有幂等读取使用此方式。独立区分加载、空、失败可重试、提交锁和成功反馈。
- 路由按页面动态导入，按需补充布局、认证、403 和 404。History 部署配置路径回退，子路径部署统一 Vite base 与 Router base。国际化按业务组织稳定键，语言切换同时更新文档 lang、标题和请求头。
