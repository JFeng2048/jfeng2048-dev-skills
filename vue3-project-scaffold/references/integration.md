# 接口、状态与路由

## 一套页面，两种互斥的启动方式

无论处于哪个阶段，页面只调用组合式函数和 src/api，业务层不导入 mock 或测试数据。列表、详情、编辑都使用同一个 HTTP 客户端。禁止按接口切换来源、在 URL 增加开关、通过 localStorage 启用 Mock，或在 catch 中返回假数据。

### 先完成页面

仅做视觉原型时先给出可看的页面、交互路径与必要的占位状态，先不发出尚未定义的请求。根据页面需要确定最小字段、稳定 ID、类型、空值和动作，在目标项目 README 中记下临时契约与待确认项。不要把原型 API 当作既有服务。下次继续时先读取这份记录和已有实现，不重新生成整套页面。

### 没有后端时演示

- 在目标根目录创建 [mock/](../assets/templates/project/mock/)，与 src 平级。只在需要原型的阶段保留。将模拟数据放在 data，按业务将行为拆到 handlers，在 routes.ts 注册 HTTP 方法和路径。示例 [书布目录](../assets/templates/project/mock/handlers/cloths.ts) 与 [业务客户端](../assets/templates/project/src/api/cloths.ts) 使用同一契约。别把样例字段带到其他产品。
- 仅 `pnpm dev:mock` 加载 mock/vite.config.ts，覆盖客户端 API 前缀为 /api。开发服务器在 HTTP 层拦截请求，未注册路径返回 404。禁止透传至真实服务。适配已有项目时检查代理、自定义 Axios 实例、拦截器和绝对 URL，禁止在演示中调用真实业务接口，尤其是写操作。
- 使用稳定、可复现、已脱敏的数据。模板通过 .env.mock.local 中的 `MOCK_SCENARIO=success|empty|slow|error` 选择一种场景，修改后重启。按业务补充无权限、重复提交、并发冲突等情形。模拟延迟不阻塞界面，出错与空数据使用不同响应。
- 列表按真实参数先过滤、稳定排序、计数再分页。演示新增、修改、删除时按需维护进程内数据，复用同一 ID 和关联键，后续列表与详情反映变更。写明重启会重置数据。没有用户要求时不引入持久化依赖。表单错误返回契约约定的字段路径，避免永远成功。
- 演示完成后记录启动命令、临时接口和未确认细节。tests/testdata 只服务于自动化测试，不作为运行时数据源。

### 接入并清理

已有服务时直接走这一步。读取 Swagger/OpenAPI 的路径前缀、安全定义、分页与错误响应，解析引用、枚举、可空字段和时间/金额类型。隔离生成代码和手写适配。比对临时契约与真实响应，在 API 层转换，业务语义无变化时不改 Vue 组件。

1. 停止演示进程，设置 .env.local 中公开的 VITE_API_BASE_URL，执行 `pnpm dev`。默认 /api 为同源地址。若服务分开部署，配置实际前缀及 CORS 或开发代理。真实失败应呈现错误与重试，不回退到 Mock。
2. 按实际范围在授权环境检查 Network 中的目标、响应内容、状态码、失败分支和写后重查。尚未就绪的接口明确标记未接通，不在同一次运行中混入模拟响应。未授权的写入或无法访问的服务标为未验证。
3. 确认已交接的接口后删除对应路由、处理器和数据。清理最后一个接口时移除 mock/、package.json 中的 dev:mock、仅供模拟的环境配置、依赖与文档。保留独立测试。不保留双份实现。重新验证正常启动、测试和构建。

## 通用接口与状态

- src/http 集中创建 Axios 实例，使用公开环境变量设 baseURL，配置超时、请求取消、语言和错误分类。VITE_ 变量会进入客户端，禁止写入私钥、长期令牌。src/api/<业务>.ts 提供按操作命名的函数，映射后端字段到稳定视图类型。组件不拼 URL。参见 [HTTP 客户端](../assets/templates/project/src/http/client.ts)。
- 若后端为本仓库 Go API，分别处理 HTTP 状态与五位业务码。20000、20100 是常见成功值。列表读取 data.list 和 data.pagination，校验错误按 errors[].field 映射，保留 request_id。错误分支 data 可能为 null。后端返回已经翻译的 message 时直接作为文本显示。FastAPI 按实际 success/code/data/meta 或 detail 响应另建适配器，禁止硬编码跨项目唯一的成功条件。
- 登录失效按接口约定处理。只有可刷新的 401 才发起刷新，排除刷新和登录端点。多个请求共享同一 refresh Promise，完成后清除。每个请求最多重试一次，非幂等写操作仅在具备安全重试条件时重放。失败清理身份并回到登录入口，403 呈现权限信息。令牌状态与日志脱敏，路由守卫只负责用户体验，数据权限由服务端强制校验。
- 页面状态优先局部 ref 和 computed。跨页面用户、组织、主题等状态才提升到 Pinia。服务端列表以参数和请求状态为准。筛选与分页需可分享时将路由 query 作为提交条件的唯一来源，解析非法值，过滤变更重置页码，浏览器前进后退恢复查询。避免双向 watch 循环。
- 搜索输入维护草稿，防抖和提交区分。快速切换时 AbortController 取消旧请求，同时用请求标识防止旧结果或 finally 覆盖最新状态。复用 [useLatestQuery](../assets/templates/project/src/composables/useLatestQuery.ts) 和 [配套测试](../assets/templates/project/tests/unit/latest-query.spec.ts)。回调把 signal 传给实际 HTTP 客户端，只有幂等读取使用此方式。独立区分加载、空、失败可重试、提交锁和成功反馈。
- 路由按页面动态导入，按需补充布局、认证、403 和 404。History 部署配置路径回退，子路径部署统一 Vite base 与 Router base。国际化按业务组织稳定键，语言切换同时更新文档 lang、标题和请求头。
