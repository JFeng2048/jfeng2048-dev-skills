# Router 生成规则

## 确定路由契约

1. 按 API 配置和业务操作列出方法、完整路径、参数名、鉴权范围、Middleware 顺序和预期响应，生成 httptest 用例。
2. 只选择一个 project.http，新项目默认 nethttp。gin 使用 [Gin 模板](../assets/http/gin/)，nethttp 使用 [标准库模板](../assets/http/nethttp/)。自然语言 net/http 对应 nethttp。标准库路由使用 ServeMux 方法模式和 PathValue。不要引入 Chi 或自建 Router 接口。切换 HTTP 框架不更改 Service、Repository、DTO 和数据库访问策略。
3. api.prefix 默认 /api/v1，根入口仅去掉前缀尾部的 /，模块追加一次公开资源路径，Resource 追加动作或路径参数。

## 选择并展开模板

通用文件来自 [assets/templates](../assets/templates/)，再合入 assets/http/<框架>/ 下的 internal/ 和 test/。保留目标相对路径，移除 .tmpl。先替换 `{{MODULE}}` 为 go.mod 模块路径。模板中的 module 或 resource 表示业务包名，Module 表示相应 Go 导出名称。只替换对应目录、文件名前缀、包声明、引用路径和导出字段，不要全局替换字符串。特别保留 `_resource.go` 后缀和 `registerResource`。例如业务包名为 user 时，module_resource.go.tmpl 变成 user_resource.go，v1.Handlers 的 Module、ModuleMiddleware 分别变成 User、UserMiddleware。`{{RESOURCE_PATH}}` 是实际公开的相对路径，不含版本前缀和首尾斜杠。`{{KEY}}` 是经过校验的路径参数名，复合键按实际顺序扩展多段。

| 目标 | 操作 |
| --- | --- |
| internal/router/router.go | 使用所选框架的 New，装配全局中间件、统一错误、Swagger 开关、健康检查和一次 v1.Register。app 提供配置和已构造的 Handler |
| internal/router/swagger.go | 单独实现 registerSwagger。按配置挂载 UI 和文档，应用鉴权和环境开关 |
| internal/router/health.go | 单独实现 registerHealth。只绑定探针，调用现有 Handler，不把存活与就绪逻辑混入业务目录 |
| internal/router/v1/router.go | 按模块增加类型明确的 Handler 字段、必要的中间件及一次 module.Register 调用。多个模块合并到同一份 Handlers 和 Register 中。导入别名区分同名 Handler 与 Router 包，不写具体端点 |
| internal/router/v1/<业务>/router.go | 从所选框架的 v1/module/router.go.tmpl 生成，接收模块 Handler 和中间件，注册本模块 Resource |
| internal/router/v1/<业务>/<业务>_resource.go | 从下表只选一个来源，承担方法、资源路径、Handler 和操作级中间件绑定。请求解析和业务处理仍由 Handler 和 Service 完成 |

| 操作范围 | Gin | net/http |
| --- | --- | --- |
| CRUD | [Resource](../assets/patterns/crud/gin/internal/router/v1/module/module_resource.go.tmpl) | [Resource](../assets/patterns/crud/nethttp/internal/router/v1/module/module_resource.go.tmpl) |
| 只读 | [Resource](../assets/patterns/readonly/gin/internal/router/v1/module/module_resource.go.tmpl) | [Resource](../assets/patterns/readonly/nethttp/internal/router/v1/module/module_resource.go.tmpl) |

- CRUD 模板只提供路由绑定。根据实际 SQL 生成对应 Handler，裁掉不存在或无权开放的操作。只读实现按 [查询规则](queries.md) 选用 patterns/readonly/internal/ 的 DTO、Service、测试及 patterns/readonly/<框架>/internal/ 的 HTTP 适配，业务包名保持一致。按数据访问方式选择对应仓储与测试。两类操作属于同一主体时合入同一个 Resource 文件，不叠加两套注册入口。
- 示例模块 user 的文件为 v1/user/router.go 与 v1/user/user_resource.go。新增业务只在 V1 入口接入一次，并在 app 装配依赖。只有实际新增的独立资源需要拆分时才在同一目录增加具名 Resource 文件并更新该模块的 router.go。禁止预拆、占位、扫描目录自动注册、重复注册和生成空模块。
- Swagger 开启时先生成 api 包。Gin 选用 github.com/swaggo/gin-swagger 和 github.com/swaggo/files，net/http 直接挂载 github.com/swaggo/http-swagger/v2。两种方式均导入当前模块的 api 包，在 /swagger/ 下保留 index.html、doc.json 及 UI 资源。运行时关闭 UI 时不挂载对应路由，不能留下公开 doc.json。若生成时就明确禁用整个 Swagger 功能，裁掉其注册文件、调用、导入及相应测试，不能生成空实现。暂时没有业务接口时同样不生成空 V1 模块。

## HTTP 适配

- Gin 使用 gin.New、gin.IRoutes、gin.HandlerFunc 与 c.Param。保留 Writer.Write 的终止语义。net/http 使用 http.NewServeMux、http.HandlerFunc、r.PathValue 和 func(http.Handler) http.Handler，写入 WriteHTTP 后立即返回。路径匹配必须经过 ServeMux.ServeHTTP，不能直接执行 Handler 方法绕过 PathValue 的填充。模板对未匹配的 404 和 405 使用统一响应，保留 Allow 和重定向。GET 在标准库中也匹配 HEAD，不额外重复注册。
- 新项目将配置前缀、Swagger UI 开关、响应器、探针 Handler、v1.Handlers 和全局 Middleware 传给 router.New。请求 ID 由根入口注册一次。按 [请求链](platform.md#请求链) 装配全局处理器。只对需要保护的模块或方法应用 RequireAccess。模板中的 ModuleMiddleware 用于整个模块共用的策略。以 Gin 的 gin.HandlerFunc 或 net/http 的 func(http.Handler) http.Handler 直接传入，全局链与模块链各自保持原顺序。
- 使用 [健康检查 Handler](../assets/templates/internal/handler/health/health_handler.go.tmpl)，设置 Writer、正数 Timeout 和依赖检查 Check。可传入连接池的 PingContext。GET /health/live 不检查外部依赖，GET /health/ready 受超时限制，依赖失败返回 HTTP 503 与 50300。

## 检查

用最终路由清单验证注册唯一性。按方法和完整路径比较，检查不同参数名表达同一路径、静态段与通配符冲突、重复前缀及与 Swagger、Health Check 的冲突。发现冲突时合并相同绑定或报告真实契约冲突，禁止忽略注册 panic、静默改名或覆盖。用根入口构造真实 Router，执行 [验收清单](verification.md#router-回归)。
