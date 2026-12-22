# 测试、Swagger 和完成条件

## 数据驱动测试

测试代码放在被测包的目录内，JSON 紧邻测试文件放在本包的 testdata/。公共 [加载器](../assets/templates/test/testutil/loader.go.tmpl) 在 test/testutil/，以 go test 运行时的包工作目录为起点。例如 internal/service/<业务>/<业务>_service_test.go 通过 `testutil.LoadCases[Case](t, "list.json")` 读取 internal/service/<业务>/testdata/list.json。不同层可以有同名文件，互不共享。禁止从仓库根目录推算路径、调用 chdir 或把所有测试数据嵌入二进制。手写的嵌入 SQL 与测试夹具分开。sqlc 的查询由生成代码持有。

- 每个动作文件为非空 JSON 数组，按场景建具名类型并逐条 t.Run。文件缺失、未知字段、空数组、尾随 JSON 应失败。跨用例不共享可变模拟状态。改用 test_data 等目录时同步修改加载器与所有用例。迁移旧集中式项目先查调用方，逐包迁移测试、路径和用例，确认无剩余引用后再移除旧入口。
- Handler 测试通过 httptest 验证输入、路由、HTTP 状态、独立业务码、请求 ID、国际化、分页和错误响应。参考 [响应测试](../assets/templates/internal/shared/response/response_test.go.tmpl)。Service 测试通过本包接口注入替身，断言业务决策、参数、调用顺序和失败时不写入。Repository 测试关注实际过滤、绑定、扫描与持久化。
- 跨包场景放 test/integration/testdata/ 或 test/e2e/testdata/，若按子包拆测试则用该子包的 testdata/。公共建库和种子夹具按引擎放 test/fixtures/，不得包含真实用户资料和凭据。通过测试专用工具加载夹具，不让业务二进制依赖测试模块。
- 对视图和复杂 SQL 验证无写路由、无不可靠详情键、软删除与租户过滤发生在聚合前、关联缺失、空集非 null、越界页保留 total、重复排序值稳定、投影非零字段正确，以及 count 和 data 使用相同绑定。若有物化视图，验证读取不会触发刷新。
- 针对实际 DDL 生成成功路径和失败用例，覆盖必填/长度/枚举、唯一冲突、默认值、零值与显式 null、条件组合、排序拒绝、分页边界和空数组、详情/列表/计数一致性、软删后不可见、无效关联、父删除受限和事务中途失败回滚。涉及鉴权时验证缺失、过期、错误受众及权限。验证不同语言下消息变化而 code、field、rule 不变。
- `test/integration` 连接明确的隔离数据库，分别用匹配方言的 DDL 验证真实约束、JOIN 和事务。每次独立建测试 schema 或使用可回滚事务，HTTP 测试也应注入同一测试事务。涉及并发和提交的测试使用独立连接及临时数据。没有测试库时明确跳过及报告，禁止清空现有数据库。

## 日志与迁移回归

- 用 [配置测试](../assets/templates/internal/infra/logger/logger_test.go.tmpl) 与 [访问日志测试](../assets/templates/test/integration/access_log_test.go.tmpl) 验证默认级别、无效配置、正常和失败请求。检查日志与 HTTP 请求 ID 一致，只有一次访问事件，未记录请求体、Cookie、令牌、查询值、未匹配的原路径或数据库错误详情。
- 按 [迁移验收](migrations.md#验证和交付) 验证选定方言的 Goose 文件及 sqlc 输入，区分静态分析、隔离库升级和真实回退。

## 数据访问回归

- sqlc 在应用根目录运行 `sqlc version`、`sqlc compile`、`sqlc generate`、`sqlc vet` 和 `sqlc diff`。核对生成前后文件清单，重复生成不得改变内容。CI 在重新生成前运行 diff 检查已提交的文件。只格式化手写 Go，生成文件以工具输出为准。执行目标引擎集成测试，不以静态分析代替实际执行。
- 验证同值更新、显式 NULL、缺失字段、生成键回读、绑定顺序、int32 溢出、空页、软删除过滤及事务读写。按真实操作测试唯一冲突、无效引用、受限删除和提交错误。测试连接只来自专用 TEST_DB_DSN 或项目已有的隔离配置。
- 修改通用模板时，交叉验证 nethttp / gin × sqlc / gorm × PostgreSQL / MySQL。按实际项目用 go list -deps ./... 检查未引入另一种 HTTP 框架、持久化依赖、无关驱动或 sqlc CLI。GORM 无需 sqlc 工具和 dbgen。业务层不导入生成包。

## 架构回归

- 核对依赖图和业务包。Handler 不导入具体仓储或数据库，Service 不导入 Gin、GORM 或具体仓储，Repository 不反向依赖 Service。跨层同名包由 app 使用导入别名装配。infra 和 shared 不引用业务。
- 选择同一主体下的关联读取和无单一主体的独立投影各做一次归属复核。只有前者时不额外生成合成业务包。没有实体表的只读接口仍应通过 Handler、Service、Repository 到达数据源。
- 多表写入测试包含第二步失败后的完整回滚、成功提交和事务内读取自己写入的记录。不要只验证 mock 的调用次数。

## Router 回归

- 先盘点真实路由和 Middleware，迁移后比较 HTTP 方法、路径、参数、鉴权、响应体和状态。对新增模块再次运行生成，检查只有一个模块注册调用。禁止同时保留旧入口注册和新入口注册。通过实际构建 Router 检测冲突，不捕获并忽略注册异常。
- 运行 [根路由测试](../assets/templates/test/integration/router_test.go.tmpl) 及 [数据文件](../assets/templates/test/integration/testdata/router.json)。已有项目先按原契约适配测试。覆盖 Swagger UI、JSON、静态资源、禁用状态，以及依赖正常、故障和存活不依赖数据库。测试必须经过实际根入口，不能在测试中手工复制路由表。
- 根据所选框架适配 [Gin 模块保护测试](../assets/http/gin/test/integration/protected_test.go.tmpl) 或 [标准库模块保护测试](../assets/http/nethttp/test/integration/protected_test.go.tmpl)。选取实际注册的读取路径，验证请求 ID、一次全局处理、JWT 拒绝与放行、公开探针、错误国际化、404、405 和 Allow。JWT 关闭时只去除相应依赖及专用测试，保留已有保护策略。分别测试 CRUD 路径参数与只读操作，避免两种框架对同一业务生成不同 URL。
- 执行 gofmt、go vet ./...、go test ./...、go build ./...。根目录有 Go 入口时额外执行 go build ./。仅有 cmd/api 入口时在入口目录执行 go build ./，输出不要覆盖已有文件。net/http 工程检查依赖树中没有 Gin 或 Chi。

## Swagger

新项目默认使用 Swaggo 和 Swagger UI。应用入口写元信息和 BasePath，Handler 注释包含标签、摘要、路径、方法、认证、语言、过滤/排序/分页参数、必填、枚举、成功及各类失败的具体 DTO。路径参数用花括号，版本前缀只出现一次。Swagger 2 中 Bearer 用 Authorization header 的 apiKey 并说明 Bearer 前缀。显式要求 OpenAPI 3 时用支持该版本的工具，验证实际输出版本。

- 按具体资源描述泛型响应，例如 `@Success 200 {object} response.Response[UserPage]`，若生成器无法解析则定义有具体 data 类型的文档 DTO。错误响应带字段明细与示例，HTTP 403 对应 40300、404 对应 40400。不要把所有响应都写成无法展开的 object。注释示例中的业务码和语言要与实际响应一致。
- 从项目根使用与 go.mod 中 github.com/swaggo/swag 版本匹配的 CLI，执行 `swag init -g cmd/api/main.go -o api --parseInternal` 生成 docs.go、swagger.json 和 swagger.yaml。遇到根目录没有 Go 文件且泛型类型无法解析时，用 -d 列举实际含 Go 源码的包目录并相对第一项指定入口，例如 `swag init -d cmd/api,internal/shared/response,internal/shared/errcode -g main.go -o api --parseInternal`。按项目补入 Handler、DTO 等具体包。先生成再编译注册生成包。仅按需解析依赖。按所选框架在 router/swagger.go 中注册 UI，默认开发环境 `/swagger/index.html`，文档 `/swagger/doc.json`，生产关闭或授权。已有路径和开关保持不变。提供可重复执行的文档生成命令和请求示例。检查规范文件可解析、路由和参数一致、引用均可解析、敏感字段未暴露。
- 按项目实际入口完成 gofmt、go mod tidy、go vet ./...、go test ./...、go build ./...，对新增并发逻辑在环境允许时运行 go test -race ./...。运行可用的 DB 集成测试和 HTTP 冒烟。检查 README 的配置、数据库准备、启动和测试命令可用，同一 DDL 再次生成不改变无关代码。

## 生成项目的 README 验收

- 在应用根目录核对 [README 模板](../assets/templates/README.md.tmpl) 的输出。目录树覆盖本次交付的源文件、配置示例、测试数据、文档和部署文件。移除模板后缀及全部占位符。排除版本控制元数据、本地秘密、临时缓存和构建二进制。树内每个路径在项目中都应存在。按需生成的文件标明用途，未生成的扩展能力不放进树中。
- 按 go.mod、直接 import 和实际工具版本填写 README 的技术栈表，逐项核对使用阶段。标准库跟随 Go 版本，sqlc 和 Goose CLI 属于生成和迁移工具，未使用的选项和间接依赖不列入。对照配置加载器、Router、Swagger 和测试结果。列出实际 HTTP 框架、路由扩展步骤、Swagger 和 Health Check 地址、开关与权限范围。区分已装配到路由的中间件与仅提供的工具函数，不能因存在 JWT 工具就宣称接口已受保护。只记录真实运行过的验证，标明未连接的外部依赖。
- README 与 AGENTS.md 中的 {{LOGGING}} 和 {{MIGRATIONS}} 按实际日志和迁移方案分别写成使用说明与维护约定。{{DATA_ACCESS}} 要替换为所选实现的维护约定。sqlc 项目写明配置、schema 和查询路径、生成包禁止手改、工具版本及命令。GORM 项目记录实体映射和迁移策略。README 中的命令从该应用根目录执行，链接只指向可访问的文档。初始化后应可脱离 Skill 仓库阅读和使用。
