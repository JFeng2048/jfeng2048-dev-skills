# 测试、Swagger 和完成条件

## 数据驱动测试

采用 [测试数据入口](../assets/templates/test/data.go.tmpl)、[加载器](../assets/templates/test/testutil/loader.go.tmpl) 和 [响应测试](../assets/templates/internal/shared/response/response_test.go.tmpl) 的模式。测试入口文件在 test 目录下，通过 Go embed 读取 JSON，业务二进制不导入测试包。默认用 `test/testdata`。项目选用 `test_data` 时一起调整 embed、加载路径、示例和文档。

- `test/testdata/<资源>/<动作>.json` 存非空数组。每项包含 name、input、mock、expected，按场景增加路径、身份、语言等类型化字段。预期 HTTP 和业务码分别断言，同时检查请求 ID、时间戳、空数组、完整分页字段及默认语言。`test/testdata/scenarios/` 放跨表流程，`fixtures/mysql/` 和 `fixtures/postgresql/` 放对应测试数据。禁止将真实用户数据、密钥放入用例。
- `*_test.go` 与被测包同目录，用 `testutil.LoadCases[Case](t,"资源/动作.json")` 读取，逐条 t.Run。每个用例独立构造 mock、执行真实服务并断言返回、调用和副作用。缺文件、空数组、字段拼错应失败。避免将预期结果直接作为 mock 业务返回。httptest 覆盖真实路由和中间件。
- 针对实际 DDL 生成成功路径和失败用例，覆盖必填/长度/枚举、唯一冲突、默认值、零值与显式 null、条件组合、排序拒绝、分页边界和空数组、详情/列表/计数一致性、软删后不可见、无效关联、父删除受限和事务中途失败回滚。涉及鉴权时验证缺失、过期、错误受众及权限。验证不同语言下消息变化而 code、field、rule 不变。
- `test/integration` 连接明确的隔离数据库，分别用匹配方言的 DDL 验证真实约束、JOIN 和事务。每次独立建测试 schema 或使用可回滚事务，HTTP 测试也应注入同一测试事务。涉及并发和提交的测试使用独立连接及临时数据。没有测试库时明确跳过及报告，禁止清空现有数据库。

## Swagger

新项目默认使用 Swaggo 和 Swagger UI。应用入口写元信息和 BasePath，Handler 注释包含标签、摘要、路径、方法、认证、语言、过滤/排序/分页参数、必填、枚举、成功及各类失败的具体 DTO。路径参数用花括号，版本前缀只出现一次。Swagger 2 中 Bearer 用 Authorization header 的 apiKey 并说明 Bearer 前缀。显式要求 OpenAPI 3 时用支持该版本的工具，验证实际输出版本。

- 按具体资源描述泛型响应，例如 `@Success 200 {object} response.Response[UserPage]`，若生成器无法解析则定义有具体 data 类型的文档 DTO。错误响应带字段明细与示例，HTTP 403 对应 40300、404 对应 40400。不要把所有响应都写成无法展开的 object。注释示例中的业务码和语言要与实际响应一致。
- 从项目根使用兼容版本的 `swag init -g cmd/api/main.go -o api --parseInternal` 生成 docs.go、swagger.json 和 swagger.yaml。遇到根目录没有 Go 文件且泛型类型无法解析时，用 -d 列举实际含 Go 源码的包目录并相对第一项指定入口，例如 `swag init -d cmd/api,internal/shared/response,internal/shared/errcode -g main.go -o api --parseInternal`。按项目补入 Handler、DTO 等具体包。先生成再编译注册生成包。仅按需解析依赖。Gin 注册 UI，默认开发环境 `/swagger/index.html`，生产关闭或授权。提供可重复执行的文档生成命令和请求示例。检查规范文件可解析、路由和参数一致、引用均可解析、敏感字段未暴露。
- 按项目实际入口完成 gofmt、go mod tidy、go vet ./...、go test ./...、go build ./...，对新增并发逻辑在环境允许时运行 go test -race ./...。运行可用的 DB 集成测试和 HTTP 冒烟。检查 README 的配置、数据库准备、启动和测试命令可用，同一 DDL 再次生成不改变无关代码。
