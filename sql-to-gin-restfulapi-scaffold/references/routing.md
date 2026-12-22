# Router 生成与迁移

## 先核对现状

1. 查看现有 Router、Handler、app 装配、配置、Swagger 生成包、探针和测试。记录方法、完整路径、尾斜杠、参数名、路由保护、Middleware 顺序、响应状态及正文。把现有契约做成 httptest 回归用例。已有项目的路径、Handler 签名、框架版本和鉴权行为优先。
2. 只选择一个 project.http，新项目默认 nethttp。gin 使用 [Gin 模板](../assets/http/gin/)，nethttp 使用 [标准库模板](../assets/http/nethttp/)。自然语言 net/http 对应 nethttp。新项目的标准库路由使用 Go 1.22+ 的方法模式和 PathValue，在 Go 1.27 上验证。不要引入 Chi 或自建 Router 接口。切换 HTTP 框架不更改 Service、Repository、DTO 和数据库访问策略。
3. 沿用已有 API 前缀。新项目默认 /api/v1，根入口仅去掉前缀尾部的 /，模块追加一次公开资源路径，Resource 追加动作或路径参数。旧项目对外路径与目录可不同，不依赖文件夹名重新推算已有 URL。

## 选择并展开模板

通用文件来自 [assets/templates](../assets/templates/)，再合入 assets/http/<框架>/ 下的 internal/ 和 test/。保留目标相对路径，移除 .tmpl。先替换 `{{MODULE}}` 为 go.mod 模块路径。模板中的 module 或 resource 表示业务包名，Module 表示相应 Go 导出名称。只替换对应目录、文件名前缀、包声明、引用路径和导出字段，不要全局替换字符串。特别保留 `_resource.go` 后缀和 `registerResource`。例如业务包名为 user 时，module_resource.go.tmpl 变成 user_resource.go，v1.Handlers 的 Module、ModuleMiddleware 分别变成 User、UserMiddleware。`{{RESOURCE_PATH}}` 是实际公开的相对路径，不含版本前缀和首尾斜杠。`{{KEY}}` 是经过校验的路径参数名，复合键按实际顺序扩展多段。

| 目标 | 操作 |
| --- | --- |
| internal/router/router.go | 使用所选框架的 New，装配全局中间件、统一错误、Swagger 开关、健康检查和一次 v1.Register。app 提供配置和已构造的 Handler |
| internal/router/swagger.go | 单独实现 registerSwagger。已有项目保留实例、UI 路径、文档 URL、鉴权和环境开关 |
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
- 迁移时先迁入原绑定和保护策略，移除旧的注册调用，再清理确认已无引用的旧路由文件。保留既有全局日志、Recovery、请求 ID、Body 上限、CORS、限流及 JWT 顺序。原路由组携带的中间件必须下沉到等效的模块或操作范围。公开接口不能被误保护，受保护接口不能丢失鉴权。
- Swagger 开启时先生成 api 包。Gin 选用 github.com/swaggo/gin-swagger 和 github.com/swaggo/files，net/http 直接挂载 github.com/swaggo/http-swagger/v2。两种方式均导入当前模块的 api 包，在 /swagger/ 下保留 index.html、doc.json 及 UI 资源。运行时关闭 UI 时不挂载对应路由，不能留下公开 doc.json。若生成时就明确禁用整个 Swagger 功能，裁掉其注册文件、调用、导入及相应测试，不能生成空实现。暂时没有业务接口时同样不生成空 V1 模块。

## HTTP 适配

- Gin 使用 gin.New、gin.IRoutes、gin.HandlerFunc 与 c.Param。保留 Writer.Write 的终止语义。net/http 使用 http.NewServeMux、http.HandlerFunc、r.PathValue 和 func(http.Handler) http.Handler，写入 WriteHTTP 后立即返回。路径匹配必须经过 ServeMux.ServeHTTP，不能直接执行 Handler 方法绕过 PathValue 的填充。模板对未匹配的 404 和 405 使用统一响应，保留 Allow 和重定向。GET 在标准库中也匹配 HEAD，不额外重复注册。
- 新项目将配置前缀、Swagger UI 开关、响应器、探针 Handler、v1.Handlers 和全局 Middleware 传给 router.New。请求 ID 由根入口注册一次。把现有全局处理器按原始执行顺序传入，不重复注入 RequestID。只对原来需要保护的模块或方法应用 RequireAccess，必要时拆出操作级保护。模板中的 ModuleMiddleware 用于整个模块共用的策略。以 Gin 的 gin.HandlerFunc 或 net/http 的 func(http.Handler) http.Handler 直接传入，全局链与模块链各自保持原顺序。
- 没有既有探针约定时，使用 [健康检查 Handler](../assets/templates/internal/handler/health/health_handler.go.tmpl)，设置 Writer、正数 Timeout 和依赖检查 Check。可传入连接池的 PingContext。GET /health/live 不检查外部依赖，GET /health/ready 受超时限制，依赖失败返回 HTTP 503 与 50300。已有探针保留原路径、响应体、状态码、超时、授权和部署探测配置，不另加默认别名。

## 检查

用最终路由清单验证注册唯一性。按方法和完整路径比较，检查不同参数名表达同一路径、静态段与通配符冲突、重复前缀及与 Swagger、Health Check 的冲突。发现冲突时合并相同绑定或报告真实契约冲突，禁止忽略注册 panic、静默改名或覆盖。用根入口构造真实 Router，执行 [验收清单](verification.md#router-回归)。
