# Go RESTful API 项目初始化与代码生成 Skill

## 1. 项目介绍

`sql-to-go-restfulapi-scaffold` 帮助 AI Agent 从 SQL 创建一个结构清晰、可以启动、便于继续开发的 Go RESTful API 项目。

新建服务时，开发者往往要重复初始化 Go Module、组织目录、配置数据库连接、注册路由、编写 CRUD 和测试。这个 Skill 把这些工作整理成统一的工程约定和可复用模板。AI Agent 根据实际表结构补齐代码，再通过编译、测试和接口请求验证结果。

新项目默认使用 **Go 1.27、标准库 net/http、sqlc、Zerolog 和 Goose**。HTTP 和数据访问可以分别指定，四种组合都支持 MySQL 与 PostgreSQL。已有项目沿用原技术栈。

| HTTP | sqlc | GORM |
| --- | --- | --- |
| `nethttp` | 默认，ServeMux + 生成的类型化 SQL | ServeMux + GORM |
| `gin` | Gin + 生成的类型化 SQL | 兼容原 Gin + GORM 项目 |

可以直接提供建表语句、视图定义或只读查询，无需先运行其他 Skill。

### 目标项目技术栈

下表说明新项目如何选型。生成到应用根目录的 README 会根据实际代码、go.mod 和工具版本列出最终采用的组件。

| 用途 | 技术 | 标准库或模块路径 | 使用阶段与选择 |
| --- | --- | --- | --- |
| 语言与依赖 | Go 1.27、Go Modules | `go.mod`、`go.sum` | 构建与依赖管理 |
| HTTP 服务与路由 | net/http 或 Gin | `net/http`、`github.com/gin-gonic/gin` | 默认标准库 ServeMux，Gin 按需选择 |
| 数据访问 | sqlc | `github.com/sqlc-dev/sqlc` | 默认在开发和 CI 阶段生成 Go 查询代码，运行时使用 `database/sql` |
| 可选 ORM | GORM | `gorm.io/gorm`、`gorm.io/driver/mysql` 或 `gorm.io/driver/postgres` | 选用 GORM 时初始化对应方言 |
| 数据库与驱动 | MySQL 或 PostgreSQL | `github.com/go-sql-driver/mysql`、`github.com/jackc/pgx/v5/stdlib` | 按目标方言选择运行时驱动 |
| 数据库迁移 | Goose | `github.com/pressly/goose/v3` | 项目管理表结构时，开发和部署阶段显式运行 CLI |
| 结构化日志 | Zerolog | `github.com/rs/zerolog` | 运行时记录请求 ID、路由模板、HTTP 状态和耗时 |
| 配置 | Viper | `github.com/spf13/viper` | 加载环境配置并绑定环境变量 |
| 参数校验 | validator | `github.com/go-playground/validator/v10` | 校验请求 DTO |
| 国际化 | Go Text | `golang.org/x/text/language` | 根据请求语言匹配消息字典 |
| 令牌 | JWT | `github.com/golang-jwt/jwt/v5` | 默认提供签发与校验能力，按路由启用 |
| API 文档 | Swaggo、Swagger UI | `github.com/swaggo/swag`、`github.com/swaggo/http-swagger/v2` 或 `github.com/swaggo/gin-swagger` | CLI 生成文档，所选框架挂载 UI |
| 测试 | Go Test、httptest | `testing`、`net/http/httptest` | 单元测试、路由测试和隔离库集成测试 |
| 部署 | Docker、Compose | `Dockerfile`、`compose.yaml` | 默认提供，可关闭 |

[项目结构](#2-项目结构) · [架构设计](#3-架构设计与设计理念) · [Router 约定](#router-目录与扩展约定) · [安装与调用](#安装与调用) · [配置说明](#6-配置说明) · [职责边界](#7-职责边界与限制)

## 2. 项目结构

下面以默认的 net/http + sqlc 项目为例展示目录。换用 Gin 时，Router 的路径与职责相同。输入为 PostgreSQL 的 `item` 表和 `category_totals` 视图。`item` 支持 CRUD、按分类筛选和软删除。`overview` 从视图读取各分类的记录数，只开放 GET。两者复用同一个数据库连接池。

### 2.1 生成后的完整目录树

新项目根目录的 [README 模板](assets/templates/README.md.tmpl) 要求 Agent 按实际生成的文件重新整理目录树。`catalog/` 是应用根目录。生成其他项目时，业务名、字段、API 路径和文件数量随 SQL 与配置变化。

- **默认**　未标记的条目展示该示例的基础结构，业务文件只在存在对应资源时生成。
- **[按需]**　由 SQL 特征、业务归属或代码复杂度决定。例如没有独立报表时，无需生成 `overview` 包。
- **[可选]**　由功能开关控制。部分开关默认开启，具体值见[配置说明](#6-配置说明)。目录上的标记适用于其全部子项。

```text
catalog/
├── AGENTS.md                                # 后续开发应遵循的分层、目录和测试规则
├── README.md                                # 应用自身的配置、启动和检查命令
├── go.mod                                   # Go Module 路径、Go 版本和依赖
├── sqlc.yaml                                # schema、业务 SQL 目录和 Go 输出配置
├── go.sum                                   # 依赖校验记录
├── .gitignore                               # 排除本地环境变量、二进制和测试产物
├── .env.example                             # 声明所需环境变量，不写入真实凭据
├── .dockerignore                            # [可选] 控制容器构建上下文
├── cmd/                                     # 程序入口
│   └── api/                                 # HTTP 服务
│       └── main.go                          # 处理进程信号、调用应用入口、设置退出码
├── internal/                                # 应用内部代码
│   ├── app/                                 # 组装依赖，管理应用生命周期
│   │   ├── app.go                           # 定义 App 及其持有的服务、连接池和日志器
│   │   ├── bootstrap.go                     # 加载配置，初始化日志和数据库，处理启动失败
│   │   ├── providers.go                     # 注入 Repository、Service、Handler 并组装 Router
│   │   ├── server.go                        # 配置并启动 http.Server，监听退出信号
│   │   └── shutdown.go                      # 限时等待请求结束，关闭连接池，按需刷新缓冲输出
│   ├── config/                              # Go 配置结构和读取逻辑
│   │   ├── config.go                        # 组合 HTTP、Database、Logging 和 API 配置
│   │   ├── loader.go                        # 读取 YAML，按环境合并，绑定环境变量
│   │   ├── validate.go                      # 检查必填项、连接池上下限和分页参数
│   │   ├── http.go                          # 定义监听地址、请求超时和关闭时限
│   │   ├── database.go                      # 定义驱动、DSN、连接池大小和探活时间
│   │   └── api.go                           # 定义路由前缀、分页大小和 Swagger UI 开关
│   ├── router/                              # Gin 和 net/http 采用相同结构
│   │   ├── router.go                        # 创建 Router，挂载全局 Middleware 和三个注册入口
│   │   ├── swagger.go                       # 按环境与开关注册 Swagger UI、文档及静态资源
│   │   ├── health.go                        # 保留存活、就绪等探针路径和行为
│   │   └── v1/                              # V1 业务路由
│   │       ├── router.go                    # 统一调用各模块的 Register
│   │       ├── item/                         # 可写业务模块
│   │       │   ├── router.go                # 组合资源路径和模块 Middleware
│   │       │   └── item_resource.go         # 当前模块的 HTTP 方法、路径和 Handler 绑定
│   │       └── overview/                    # [按需] 独立报表模块
│   │           ├── router.go                # 注册概览资源
│   │           └── overview_resource.go     # 仅绑定 GET /overview
│   ├── middleware/                          # HTTP 请求链
│   │   ├── http.go                          # 请求 ID、404/405、请求体上限和可选令牌校验
│   │   ├── access_log.go                    # 记录请求 ID、路由和 HTTP 状态
│   │   ├── recovery.go                      # 恢复 panic，返回统一错误响应
│   │   ├── http_test.go                     # 验证中间件行为
│   │   └── testdata/                        # 中间件测试输入
│   │       └── jwt.json                     # [可选] JWT 校验用例
│   ├── handler/                             # HTTP 请求与响应
│   │   ├── health/
│   │   │   └── health_handler.go            # 执行存活与限时依赖检查
│   │   └── v1/                              # 与 Router 的版本对应
│   │       ├── item/                        # 可写资源
│   │       │   ├── item_handler.go          # 绑定路径、请求体和查询参数，调用 Service
│   │       │   ├── item_handler_test.go     # 用 httptest 验证请求处理
│   │       │   └── testdata/                # HTTP 层用例
│   │       │       └── list.json            # 非法页码、重复参数和分页上限
│   │       └── overview/                    # [按需] 只读报表接口
│   │           ├── overview_handler.go      # 解析聚合阈值和分页参数
│   │           ├── overview_handler_test.go # 验证响应、错误和写入限制
│   │           └── testdata/                # 报表 HTTP 用例
│   │               └── list.json            # 空页、非法条件、拒绝写入和异常响应
│   ├── service/                             # 业务操作与 Repository 接口声明
│   │   ├── item/                            # 可写资源
│   │   │   ├── item_service.go              # 校验输入，协调读写，返回响应 DTO
│   │   │   ├── item_repository.go           # 声明当前 Service 需要的仓储方法
│   │   │   ├── item_service_test.go         # 检查无效输入在写入前被拒绝
│   │   │   └── testdata/                    # Service 层用例
│   │   │       └── create.json              # 缺少必填字段、空白值
│   │   └── overview/                        # [按需] 只读报表
│   │       ├── overview_service.go          # 校验统计范围并调用读取接口
│   │       ├── overview_repository.go       # 只声明读取结果所需的方法
│   │       ├── overview_service_test.go     # 验证条件转交和拒绝路径
│   │       └── testdata/                    # 报表业务用例
│   │           └── list.json                # 未传、零值、正数和负数阈值
│   ├── repository/                          # 数据访问和持久化实现
│   │   ├── dbgen/                           # sqlc 生成，禁止手改
│   │   │   ├── db.go                        # DBTX、Queries、New 和 WithTx
│   │   │   ├── models.go                    # 用到的表和视图类型
│   │   │   ├── item.sql.go                  # item.sql 的参数、结果和查询方法
│   │   │   └── overview_query.sql.go        # [按需] 概览视图的查询方法
│   │   ├── item/                            # 实体读写
│   │   │   ├── sql/
│   │   │   │   └── item.sql                 # 具名 CRUD、按分类计数与分页
│   │   │   ├── item_repository.go           # 实现创建、按键读取、修改和软删除
│   │   │   ├── item_query.go                # [按需] 将过滤、计数和分页查询拆到同包
│   │   │   ├── item_repository_test.go      # 使用隔离数据库验证数据访问
│   │   │   └── testdata/                    # Repository 层用例
│   │   │       ├── write.json               # 写入、回读、软删除和事务回滚
│   │   │       └── list.json                # 分类、排序和分页
│   │   └── overview/                        # [按需] 视图查询
│   │       ├── overview_repository.go       # 持有数据库句柄，创建仓储实例
│   │       ├── overview_query.go            # 对同一组过滤条件分别执行计数和分页
│   │       ├── sql/                         # [按需] 由 sqlc 编译的只读 SQL
│   │       │   └── overview_query.sql       # category_totals 的过滤、总数与分页
│   │       ├── overview_repository_test.go  # 检查参数绑定及计数与分页的边界
│   │       └── testdata/                    # 报表查询用例
│   │           └── list.json                # 无过滤、零值和正数的绑定参数
│   ├── dto/                                 # 独立的 HTTP/API 数据契约
│   │   ├── item/                            # 可写资源的输入和输出
│   │   │   ├── item_request.go              # 创建请求和部分更新请求
│   │   │   ├── item_response.go             # 对外返回的字段和 Model 转换
│   │   │   └── item_filter.go               # 列表过滤与分页条件
│   │   └── overview/                        # [按需] 只读查询投影
│   │       ├── overview_filter.go           # 统计过滤条件
│   │       └── overview_response.go         # 分组键与每组记录数
│   ├── infra/                               # Infrastructure 技术实现
│   │   ├── database/                        # 连接与事务
│   │   │   ├── database.go                  # 通过 pgx 的 database/sql 驱动初始化连接池并探活
│   │   │   ├── errors.go                    # 识别 PostgreSQL 约束错误，保留原始原因
│   │   │   └── transaction.go               # [按需] 在同一事务句柄上构造多个仓储
│   │   └── logger/                          # 日志基础设施
│   │       ├── logger.go                    # 创建 Zerolog，统一 HTTP 访问日志字段
│   │       ├── logger_test.go               # 校验默认值与无效日志配置
│   │       └── testdata/
│   │           └── config.json              # 日志级别、格式和输出目标
│   └── shared/                              # 跨业务共享的基础能力
│       ├── auth/                            # [可选] JWT 基础组件
│       │   └── jwt.go                       # 签发和校验令牌的工具，不包含业务授权策略
│       ├── errcode/                         # 对外错误协议
│       │   └── code.go                      # 维护五位业务码与 HTTP 状态的映射
│       ├── pagination/                      # 分页参数
│       │   ├── page.go                      # 校验页码、每页数量和偏移量
│       │   ├── bounds.go                    # [按需] 转换生成查询的 int32 分页参数
│       │   ├── bounds_test.go               # 检查负数与溢出
│       │   └── testdata/
│       │       └── bounds.json              # 偏移量边界
│       ├── patch/                           # [按需] 部分更新
│       │   ├── field.go                     # 区分未传、显式 null 与实际值
│       │   ├── field_test.go                # 验证三态解码
│       │   └── testdata/                    # 字段解析用例
│       │       └── patch.json               # 未传、清空、false 和类型错误
│       └── response/                        # 统一 JSON 响应
│           ├── response.go                  # 响应结构、分页结果与语言选择
│           ├── http.go                      # 标准库响应写入，探针也可复用
│           ├── response_test.go             # 验证业务码、语言和请求 ID
│           ├── locales/                     # 嵌入应用的消息字典
│           │   ├── zh-CN.json               # 简体中文提示
│           │   └── en.json                  # 英文提示
│           └── testdata/                    # 响应测试用例
│               └── response.json            # 错误响应、语言回退和空列表
├── configs/                                 # 应用运行时读取的非敏感配置
│   ├── config.yaml                          # 所有环境共享的基线值
│   ├── config.dev.yaml                      # 开发环境覆盖项
│   ├── config.test.yaml                     # 测试环境覆盖项
│   └── config.prod.yaml                     # 生产环境覆盖项
├── database/                                # SQL 结构资料
│   └── migrations/                          # Goose 迁移，sqlc 直接读取此处的 Up 段
│       └── postgresql/                      # 示例使用 PostgreSQL
│           ├── 00001_create_item.sql        # 创建 item 表、主键及唯一约束
│           └── 00002_category_totals.sql    # [按需] 在表之后创建统计视图
├── api/                                     # [可选] Swagger 生成产物
│   ├── docs.go                              # 供 Go 程序注册接口文档
│   ├── swagger.json                         # 供 API 工具导入
│   └── swagger.yaml                         # 供开发者阅读和比较
├── test/                                    # 跨包测试支持
│   ├── fixtures/                             # [按需] 隔离测试库的种子数据
│   │   └── postgresql/
│   │       └── seed.sql                     # 创建概览测试所需的有效和已删除记录
│   ├── integration/
│   │   ├── router_test.go                   # 根入口、探针、Swagger 与错误响应
│   │   ├── access_log_test.go               # 透传请求 ID、校验访问日志和敏感值过滤
│   │   ├── protected_test.go                # 全局 Middleware 和模块 JWT 作用范围
│   │   └── testdata/
│   │       ├── access_log.json              # 正常、依赖故障与未匹配请求
│   │       └── router.json                  # 现有路由契约和开关用例
│   └── testutil/                            # 通用测试工具
│       ├── loader.go                        # 读取调用方测试包下的 testdata
│       └── loader_test.go                   # 拒绝空用例、未知字段和尾随内容
├── deployments/                             # [可选] 容器部署文件
│   ├── Dockerfile                           # 构建应用镜像
│   └── compose.yaml                         # 声明 API 和数据库服务
└── docs/                                    # 生成项目的开发文档
    ├── architecture.md                      # 业务归属、依赖方向和架构约定
    ├── development.md                       # 本地开发与验证步骤
    ├── api.md                               # 接口方法和路径
    └── error-codes.md                       # 业务码和错误含义
```

### 2.2 如何读这棵树

**看启动过程，从 `cmd/api/main.go` 开始。** `bootstrap.go` 加载配置并建立连接，`providers.go` 将 Repository 注入 Service，再将 Service 注入 Handler。Router 绑定路由后，`server.go` 启动 HTTP 服务。收到退出信号时，`shutdown.go` 等待在途请求结束，再释放连接池等资源。

**追踪一次请求，从路由开始。** 例如 `GET /api/v1/item?category=a&page=1&page_size=20` 会经过以下文件。路径相对 `internal/`。

```text
router/router.go                     装配全局 Middleware 和 V1
    ↓
router/v1/router.go                  注册 item 模块
    ↓
router/v1/item/router.go             拼接模块路径 /api/v1/item
    ↓
router/v1/item/item_resource.go       绑定 GET 到 Handler.List
    ↓
handler/v1/item/item_handler.go     绑定分类、页码和每页数量
    ↓
service/item/item_service.go       处理应用逻辑，调用本包声明的接口
    ↓
repository/item/item_query.go      用同一过滤条件查询总数和当前页
    ↓
repository/dbgen/item.sql.go      执行由 item/sql/item.sql 生成的参数化查询
    └─ 仓储把结果转换为 dto/item/item_response.go 定义的对外类型
```

结果沿调用链返回，Handler 通过 `shared/response` 输出列表、分页信息和请求 ID。

**修改配置时，区分这四个位置。**

| 位置 | 示例 | 用途 |
| --- | --- | --- |
| `internal/config/` | `database.go` | 定义配置字段、Go 类型和校验规则 |
| `configs/` | `config.dev.yaml` | 调整某个运行环境的非敏感值 |
| `internal/infra/database/` | `database.go` | 将配置应用到驱动、连接池和连接检查 |
| `database/migrations/` | `postgresql/00001_create_item.sql` | 管理数据库结构和版本，也是 sqlc 的结构来源 |

### sqlc 与 GORM 的文件差异

| 修改目标 | 默认 sqlc | 选择 GORM |
| --- | --- | --- |
| 数据库映射 | 从 schema 和查询生成 `repository/dbgen/`，只在 Repository 内使用 | 手写 `internal/model/<实体>.go` 和必要的列映射 |
| 修改过滤条件 | 在业务包的 `sql/` 同步修改 count 与 list，重新生成，检查参数类型 | 在同包构造查询条件，复杂 SQL 可用 go:embed |
| 连接与事务 | `*sql.DB` 和 `*sql.Tx` 共用 dbgen.DBTX | `*gorm.DB` 注入仓储 |
| 新增模块 | 将新的 SQL 目录加入 sqlc.yaml，文件基名和方法名在生成包内唯一 | 直接扩展具体仓储，无需 sqlc.yaml 或 dbgen |

两种方式都只生成选定方言的驱动。明确要求单项目运行时支持双引擎时，sqlc 分别生成两个包，在 Repository 内处理方言差异。切换 HTTP 框架不影响 SQL 或 Service。

### Router 目录与扩展约定

每个项目只选用一种 HTTP 框架。以 user 模块为例，从外到内依次注册，路由文件只绑定处理方法，参数解析和业务操作仍在 Handler 和 Service。

```text
internal/router/
├── router.go
├── swagger.go
├── health.go
└── v1/
    ├── router.go
    └── user/
        ├── router.go
        └── user_resource.go
```

| 文件 | 职责 |
| --- | --- |
| `router/router.go` | 初始化 Gin Engine 或 http.ServeMux，组装全局 Middleware、Swagger、Health Check 和 V1。应用把最终结果交给 http.Server |
| `router/swagger.go` | 保留 Swagger 开关、环境限制、访问路径及保护策略。默认 UI 为 `/swagger/index.html`，文档为 `/swagger/doc.json` |
| `router/health.go` | 只注册探针并调用 Health Handler。保留已有探针的路径、返回格式、状态码和依赖检查 |
| `router/v1/router.go` | 持有各模块的 Handler，逐个调用注册入口。这里不定义具体业务 URL |
| `router/v1/user/router.go` | 接收版本前缀及模块 Middleware，调用当前模块的 Resource 注册函数 |
| `router/v1/user/user_resource.go` | 声明 HTTP 方法、路径与 Handler 的对应关系。CRUD 和已有的关联读取可以放在同一个文件 |

**新增模块**时，在 app 装配 Handler，在 V1 入口添加一次模块注册。模块目录初始只有 `router.go` 和一个 `<业务>_resource.go`。给现有模块新增接口时先修改当前 Resource 文件。只有出现独立的子资源后才拆分，拆分后仍从该模块的 `router.go` 汇总。不要在 Handler、根入口或旧的扁平文件中重复注册。

**框架选择**在生成时完成。Gin 使用 `gin.IRoutes` 和 `c.Param("id")`，原生实现使用 `http.ServeMux` 的方法模式和 `r.PathValue("id")`。例如同一个详情接口可以分别注册成 `GET /api/v1/user/:id` 和 `GET /api/v1/user/{id}`，客户端请求均为 `GET /api/v1/user/42`。版本前缀只拼一次，探针与 Swagger 独立于该前缀。两种实现均无需额外路由框架。

**兼容已有项目**时先记录旧路由清单和 Middleware 顺序，再迁移绑定。已有路径优先。没有探针约定的新项目才采用以下默认值。

| 请求 | 正常行为 | 失败行为 |
| --- | --- | --- |
| `GET /health/live` | HTTP 200，业务码 20000，`data.status=ok` | 不访问数据库，避免把外部依赖故障误判为进程退出 |
| `GET /health/ready` | HTTP 200，业务码 20000，`data.status=ready` | 必要依赖缺失、超时或检查失败，返回 HTTP 503 和 50300，不暴露内部错误 |

详细模板和替换规则见 [Router 生成与迁移](references/routing.md)。回归测试通过实际根入口检查全局请求 ID、JWT、文档开关、探针、只读方法、404、405 与 Allow。

### 2.3 默认内容与扩展方式

| 场景 | 对生成结构的影响 |
| --- | --- |
| 从一张普通表初始化 | 创建启动入口、配置、路由、三层业务包、DTO、Model、必要的公共组件和基础测试 |
| 已有主体下增加跨表查询 | 在原业务包内增加方法，按需拆出 `*_query.go`、`*_statistics.go` 或 `sql/` |
| 只提供视图或独立 SELECT | 按查询用途组织只读接口和结果 DTO。没有实体表时无需创建持久化 Model |
| 多个 Repository 协作写入 | 由 Service 组织操作，在 `infra/database/` 复用事务执行器 |
| 只使用一种数据库 | 保留目标驱动和对应 SQL，不复制两套 Repository |
| 需要缓存、额外中间件或跨包测试 | 按需增加 `infra/cache/`、相应中间件、`test/fixtures/`、`test/integration/` 或 `test/e2e/` |

AI Agent 按项目需求选用 [通用模板](assets/templates/) 和 [只读查询参考实现](assets/patterns/readonly/internal/)，再补齐应用入口和业务代码。下方的扩展示例演示项目规模变大后如何拆分文件。

<details>
<summary>展开另一种项目布局，查看多环境配置、关联查询、数据库迁移、缓存、集成测试及部署文件</summary>

这里以 Gin + GORM 的 `user` 和 `overview` 举例。`[选]` 表示按需启用，`[拆]` 表示从同包现有文件中拆分。下列文件不会全部默认生成。

```text
project/
├── AGENTS.md                                # 项目长期开发约定，约束分层、数据访问和验收
├── README.md                                # 本项目的依赖、环境变量、启动和测试命令
├── go.mod                                   # Go 模块路径、工具链要求和依赖版本
├── go.sum                                   # 所用模块的校验记录
├── .gitignore                               # 忽略本地密钥、日志、二进制和测试产物
├── .env.example                             # 列出必需环境变量和非敏感示例值
├── .dockerignore                            # [选] 排除容器构建不需要的文件和本地秘密
├── cmd/                                     # 可执行程序入口
│   └── api/                                 # HTTP 服务
│       └── main.go                          # 创建进程上下文，接收退出信号，启动应用并设置退出码
├── internal/                                # 本应用的 Go 代码
│   ├── app/                                 # 应用初始化、依赖装配与生命周期
│   │   ├── app.go                           # 定义 App，持有服务实例和需要释放的资源
│   │   ├── bootstrap.go                     # 按顺序加载配置、初始化依赖，处理启动失败
│   │   ├── providers.go                     # 构造仓储、业务服务、Handler，注入事务执行器
│   │   ├── server.go                        # 组装 http.Server，应用监听地址与超时，启动监听
│   │   ├── shutdown.go                      # 停止接收请求，等待在途请求，依次释放资源
│   │   ├── app_test.go                      # 验证启动失败清理、正常关闭与重复关闭
│   │   └── testdata/                        # 启动和退出场景
│   │       └── lifecycle.json               # 模拟依赖失败、退出超时等场景的输入和预期
│   ├── config/                              # 配置的 Go 类型、加载和校验
│   │   ├── config.go                        # 定义根 Config，组合各配置段和程序默认值
│   │   ├── loader.go                        # 选择环境，合并 YAML，绑定环境变量并解码
│   │   ├── validate.go                      # 验证必填项、范围、超时及配置项之间的约束
│   │   ├── http.go                          # 监听地址、读写与空闲超时、请求体上限、退出期限
│   │   ├── database.go                      # 数据库方言、DSN、连接池容量、连接寿命和探活时限
│   │   ├── logger.go                        # 日志级别、格式、输出目标和敏感字段处理
│   │   ├── api.go                           # 路由前缀、分页默认值与上限、语言、文档开关
│   │   ├── auth.go                          # [选] JWT 签发方、受众、有效期与密钥绑定
│   │   ├── cache.go                         # [选] 缓存地址、认证、超时与连接参数
│   │   ├── middleware.go                    # [选] 可信代理、CORS 白名单、限流阈值
│   │   ├── loader_test.go                   # 验证覆盖顺序、缺失文件、非法值及敏感项校验
│   │   └── testdata/                        # 配置测试输入，不包含真实连接信息
│   │       ├── load.json                    # 环境选择、变量覆盖与错误期望
│   │       ├── config.yaml                  # 测试专用基础配置
│   │       └── config.test.yaml             # 测试专用环境覆盖项
│   ├── router/                              # Gin 和 net/http 采用相同结构
│   │   ├── router.go                        # 创建 Router，挂载全局 Middleware 和三个注册入口
│   │   ├── swagger.go                       # 按环境与开关注册 Swagger UI、文档及静态资源
│   │   ├── health.go                        # 保留存活、就绪等探针路径和行为
│   │   └── v1/                              # V1 业务路由
│   │       ├── router.go                    # 统一调用各模块的 Register
│   │       ├── user/                         # 可写业务模块
│   │       │   ├── router.go                # 组合资源路径和模块 Middleware
│   │       │   └── user_resource.go         # 当前模块的 HTTP 方法、路径和 Handler 绑定
│   │       └── overview/                    # [按需] 独立报表模块
│   │           ├── router.go                # 注册概览资源
│   │           └── overview_resource.go     # 仅绑定 GET /overview
│   ├── middleware/                          # 请求进入业务前后的通用处理
│   │   ├── http.go                          # RequestID、Routing、RequireAccess 和 MaxBody
│   │   ├── http_test.go                     # 验证缺少令牌、过期、错误受众和正常访问
│   │   ├── recovery.go                      # 恢复 panic，记录内部诊断，避免重复写响应
│   │   ├── access_log.go                    # 按请求 ID 记录方法、路由、耗时和状态，隐藏敏感值
│   │   ├── timeout.go                       # [选] 为下游请求上下文设置截止时间
│   │   ├── cors.go                          # [选] 处理允许的来源、方法和预检请求
│   │   ├── rate_limit.go                    # [选] 实施限流并统一返回 429
│   │   ├── permission.go                    # [选] 检查路由所需权限，记录级授权交给 Service
│   │   └── testdata/                        # 中间件测试数据
│   │       └── jwt.json                     # 不同令牌场景及期望的 HTTP 状态和业务码
│   ├── handler/                             # HTTP 请求绑定和响应转换
│   │   ├── health/                          # 运行状态端点
│   │   │   └── health_handler.go            # 存活检查和依赖就绪结果，避免暴露连接详情
│   │   └── v1/                              # 与 router/v1 的公开接口对应
│   │       ├── user/                        # 可写实体示例
│   │       │   ├── user_handler.go          # 构造 Handler，处理创建、详情、列表、修改、删除
│   │       │   ├── user_order.go            # [拆] 解析用户键和订单筛选条件，调用用户服务
│   │       │   ├── user_handler_test.go     # 通过 httptest 校验协议、参数与错误响应
│   │       │   └── testdata/                # 用户接口请求及预期响应
│   │       │       ├── create.json          # 合法请求、缺失字段、格式错误
│   │       │       ├── detail.json          # 可见、不存在和已删除记录
│   │       │       ├── list.json            # 分页、筛选、非法排序和空数组
│   │       │       ├── update.json          # 部分更新、显式清空和不可写字段
│   │       │       ├── delete.json          # 成功、重复删除和关联冲突
│   │       │       └── orders.json          # 按用户读取订单时的路径与查询参数
│   │       └── overview/                    # 独立只读报表示例
│   │           ├── overview_handler.go      # 校验结果过滤条件，返回分页投影
│   │           ├── overview_handler_test.go # 验证只读路由、参数校验和服务异常
│   │           └── testdata/                # 报表 HTTP 用例
│   │               └── list.json            # 空页、非法筛选、拒绝写请求和隐藏内部错误
│   ├── service/                             # 业务规则、授权、依赖接口与事务编排
│   │   ├── user/                            # 用户业务
│   │   │   ├── user_service.go              # 定义 Service 和构造函数，对外提供业务操作
│   │   │   ├── user_repository.go           # 声明所需的读写接口，可同时依赖多个仓储
│   │   │   ├── user_order.go                # [拆] 检查用户可见范围，协调关联读取
│   │   │   ├── user_errors.go               # [拆] 声明业务错误，供 HTTP 层识别
│   │   │   ├── user_service_test.go         # 注入仓储替身，验证业务判断和调用参数
│   │   │   └── testdata/                    # 用户业务输入、依赖返回及预期行为
│   │   │       ├── create.json              # 唯一性、引用有效性和失败时禁止写入
│   │   │       ├── detail.json              # 数据归属与可见性判断
│   │   │       ├── list.json                # 允许的过滤条件和访问范围
│   │   │       ├── update.json              # 零值、显式置空与状态变化
│   │   │       ├── delete.json              # 删除策略、仍有引用和失败回滚
│   │   │       └── orders.json              # 用户可见范围及跨仓储调用
│   │   └── overview/                        # 独立概览业务
│   │       ├── overview_service.go          # 限制查询范围，校验统计口径并调用仓储
│   │       ├── overview_repository.go       # 仅声明读取投影所需的方法
│   │       ├── overview_service_test.go     # 验证合法条件和拒绝路径
│   │       └── testdata/                    # 概览业务用例
│   │           └── list.json                # 未传条件、显式零值、有效阈值与越界值
│   ├── repository/                          # GORM 和原生 SQL 的具体实现
│   │   ├── user/                            # 用户实体与关联读取
│   │   │   ├── user_repository.go           # 构造仓储，读写实体或同一聚合内的多张表
│   │   │   ├── user_query.go                # [拆] 构造筛选、总数、稳定排序与分页查询
│   │   │   ├── user_scope.go                # [拆] 复用租户、权限范围与软删除条件
│   │   │   ├── user_order.go                # [拆] 查询用户的订单，处理 JOIN 和主记录去重
│   │   │   ├── user_statistics.go           # [拆] 按用户统计汇总，复用相同的可见范围
│   │   │   ├── sql/                         # [选] 长查询通过 go:embed 嵌入
│   │   │   │   ├── orders.sql               # 按用户查询关联记录的参数化 SQL
│   │   │   │   ├── statistics.mysql.sql     # [选] 仅 MySQL 需要的统计语法
│   │   │   │   └── statistics.postgres.sql  # [选] 同一统计的 PostgreSQL 方言版本
│   │   │   ├── user_repository_test.go      # 验证绑定、写入范围、软删除和关联查询
│   │   │   └── testdata/                    # 仓储参数与预期结果
│   │   │       ├── create.json              # 数据库默认值和唯一约束
│   │   │       ├── list.json                # 筛选组合、总数与稳定翻页
│   │   │       ├── update.json              # 更新列白名单与受影响行数
│   │   │       ├── delete.json              # 存活条件与删除标记
│   │   │       └── orders.json              # 一对多结果、重复记录和空关联
│   │   └── overview/                        # 独立报表的数据访问
│   │       ├── overview_repository.go       # 持有数据库句柄，构造只读仓储
│   │       ├── overview_query.go            # 共享投影过滤条件，分别执行计数与分页
│   │       ├── sql/                         # 经过审查的只读 SQL
│   │       │   └── source.sql               # 视图读取、CTE 或分组查询的结果来源
│   │       ├── overview_repository_test.go  # 验证过滤绑定和计数不带分页限制
│   │       └── testdata/                    # 报表仓储用例
│   │           └── list.json                # 无过滤、绑定零值和正数阈值
│   ├── dto/                                 # 按业务定义层间数据类型
│   │   ├── user/                            # 可写实体的协议类型
│   │   │   ├── user_request.go              # 创建与部分更新的不同输入类型
│   │   │   ├── user_response.go             # 详情和列表可公开的字段
│   │   │   ├── user_filter.go               # 筛选、排序和分页条件
│   │   │   ├── user_order.go                # [拆] 用户订单的过滤与关联结果类型
│   │   │   └── user_mapper.go               # [拆] 持久化数据到响应对象的字段转换
│   │   └── overview/                        # 只读投影类型
│   │       ├── overview_filter.go           # 聚合阈值与分页输入
│   │       └── overview_response.go         # 最终查询列、扫描别名与响应字段
│   ├── model/                               # 按真实表定义持久化映射
│   │   ├── user.go                          # 用户表的键、字段、可空性和软删除映射
│   │   ├── order.go                         # 订单表映射，供用户关联查询复用
│   │   └── order_item.go                    # [选] 存在明细表时映射其字段与关联键
│   ├── infra/                               # 不依赖具体业务的技术组件
│   │   ├── database/                        # 数据库连接与事务
│   │   │   ├── database.go                  # Open 选择驱动，初始化 GORM、连接池与 Ping
│   │   │   ├── transaction.go               # [选] Within 用同一事务句柄创建所需仓储
│   │   │   └── errors.go                    # [拆] 识别驱动错误，区分唯一冲突和引用冲突
│   │   ├── logger/                          # 日志基础设施
│   │   │   ├── logger.go                    # 初始化 Zerolog，配置输出和访问日志字段
│   │   │   ├── gorm.go                      # 将慢查询和数据库错误接入脱敏日志
│   │   │   ├── logger_test.go               # 检查日志配置
│   │   │   └── testdata/
│   │   │       └── config.json              # 配置输入和预期结果
│   │   ├── cache/                           # [选] 缓存客户端
│   │   │   └── redis.go                     # 初始化客户端、连接检查和关闭
│   │   ├── storage/                         # [选] 文件或对象存储
│   │   │   └── client.go                    # 创建存储客户端，封装上传、读取与关闭
│   │   └── httpclient/                      # [选] 对外 HTTP 连接
│   │       └── client.go                    # 共享连接池、超时、传输配置与追踪
│   └── shared/                              # 多个业务共同使用的协议和基础能力
│       ├── auth/                            # [选] 访问令牌
│       │   └── jwt.go                       # 签发和校验 JWT，验证主体、算法、受众与期限
│       ├── errcode/                         # 对外错误协议
│       │   └── code.go                      # 注册五位业务码，推导 HTTP 状态
│       ├── pagination/                      # 通用分页输入
│       │   └── page.go                      # 校验页码、每页数量、重复参数和偏移溢出
│       ├── patch/                           # 部分更新
│       │   ├── field.go                     # 区分字段未传、显式 null 和已传值
│       │   ├── field_test.go                # 验证三态解码和非法类型
│       │   └── testdata/                    # 解码用例
│       │       └── patch.json               # 未传、清空、布尔零值和错误类型
│       └── response/                        # 统一 HTTP 响应
│           ├── response.go                  # 响应结构、分页结果、语言协商与 JSON 输出
│           ├── http.go                      # 标准库响应写入，探针也可复用
│           ├── gin.go                       # 仅 Gin 项目需要的响应适配
│           ├── response_test.go             # 验证响应码、翻译、请求 ID 和空列表
│           ├── locales/                     # 通过 go:embed 随程序发布的消息字典
│           │   ├── zh-CN.json               # 简体中文业务提示和字段校验提示
│           │   └── en.json                  # 英语业务提示和字段校验提示
│           └── testdata/                    # 响应测试用例
│               └── response.json            # 语言权重、回退、状态码和字段错误
├── api/                                     # [选] Swagger 生成产物
│   ├── docs.go                              # 供应用导入并注册的接口描述
│   ├── swagger.json                         # 供接口工具导入的 JSON 规范
│   └── swagger.yaml                         # 便于阅读和比较的 YAML 规范
├── configs/                                 # 部署时可读取的非敏感配置值
│   ├── config.yaml                          # 跨环境共用的基线值
│   ├── config.dev.yaml                      # 开发环境差异，例如调试日志和 Swagger UI
│   ├── config.test.yaml                     # 测试环境差异，例如较短的超时
│   ├── config.staging.yaml                  # [选] 预发布环境差异
│   └── config.prod.yaml                     # 生产环境差异，例如关闭 Swagger UI
├── database/                                # 建库和结构变更资料，与运行时查询分开
│   ├── migrations/                          # Goose 版本化 SQL，按实际方言选用
│   │   ├── mysql/                           # MySQL 示例
│   │   │   └── 00001_init.sql               # 在同一个文件编写 Up 和可用的 Down
│   │   └── postgresql/                      # PostgreSQL 示例
│   │       └── 00001_init.sql               # 维护该方言的初始结构及回退方案
│   └── seeds/                               # [选] 应用需要的非敏感初始数据
│       ├── mysql.sql                        # MySQL 初始化数据
│       └── postgresql.sql                   # PostgreSQL 初始化数据
├── test/                                    # 跨包测试和共享工具
│   ├── testutil/                            # 测试辅助包
│   │   ├── loader.go                        # LoadCases 从当前测试包的 testdata 读取 JSON
│   │   ├── loader_test.go                   # 拒绝未知字段、空数组和尾随 JSON
│   │   ├── database.go                      # [选] 初始化隔离测试库并清理测试资源
│   │   └── request.go                       # [选] 构造 HTTP 测试请求和公共请求头
│   ├── fixtures/                            # [选] 可丢弃的测试库数据
│   │   ├── mysql/                           # MySQL 测试数据
│   │   │   └── seed.sql                     # 正常、删除、受引用等测试记录
│   │   └── postgresql/                      # PostgreSQL 测试数据
│   │       └── seed.sql                     # 与 MySQL 用例语义一致的测试记录
│   ├── integration/                         # [选] 使用目标引擎验证跨包数据行为
│   │   ├── router_test.go                   # 根路由与探针回归
│   │   ├── access_log_test.go               # 访问日志、请求上下文与敏感信息检查
│   │   ├── protected_test.go                # 模块鉴权与全局中间件
│   │   ├── transaction_test.go              # 多表写入、事务内回读和失败回滚
│   │   ├── overview_test.go                 # 视图过滤、聚合计数和分页顺序
│   │   └── testdata/                        # 集成测试场景
│   │       ├── router.json                  # HTTP 状态、响应、Swagger 开关
│   │       ├── access_log.json              # 访问日志场景
│   │       ├── transaction.json             # 成功与中途失败的步骤及数据库预期
│   │       └── overview.json                # 多组源行与期望的结果行
│   └── e2e/                                 # [选] 从 HTTP 入口验证完整业务路径
│       ├── api_test.go                      # 执行请求序列并检查响应和可见状态
│       └── testdata/                        # 端到端场景
│           └── api.json                     # 请求顺序、身份、期望状态和响应
├── deployments/                             # [选] 构建与运行配置
│   ├── Dockerfile                           # 多阶段构建 API 镜像
│   ├── compose.yaml                         # 启动服务和选定数据库，配置健康检查
│   └── nginx.conf                           # [选] 反向代理、请求体上限与转发头
└── docs/                                    # 针对生成项目维护的文档
    ├── architecture.md                      # 业务包归属、依赖方向与事务边界
    ├── development.md                       # 本地启动、添加接口、运行测试与更新文档
    ├── database-design.md                   # [选] 字段含义、逻辑关联和删除策略
    ├── api.md                               # 接口说明、请求及响应示例
    └── error-codes.md                       # 业务码、HTTP 状态和处理建议
```

#### 应用如何启动和退出

从 `main.go` 开始，按下表查找每个阶段的入口。启动失败时，先查看失败发生在哪一步，再检查该步骤已创建的资源是否释放。

| 顺序 | 入口文件 | 要看清的问题 |
| --- | --- | --- |
| 1 | `cmd/api/main.go` | 进程从哪里开始，如何把退出信号交给应用，启动错误如何影响退出码 |
| 2 | `internal/app/app.go` | 应用拥有哪些资源，谁负责启动、关闭和释放它们 |
| 3 | `internal/app/bootstrap.go` | 先调用 `config` 加载并校验配置，再初始化日志、数据库和已启用的依赖。后续初始化失败时释放已打开的资源 |
| 4 | `internal/app/providers.go` | 用数据库句柄构造 Repository，将其注入 Service，再将 Service 注入 Handler。需要跨仓储事务时，在这里绑定同一事务下的仓储构造函数 |
| 5 | `internal/router/router.go` 和 `internal/router/v1/router.go` | 注册全局中间件、健康检查、V1 模块，再由各模块的 Resource 文件绑定 Handler 方法 |
| 6 | `internal/app/server.go` | 将路由引擎交给 HTTP Server，应用监听地址和超时。必要依赖就绪后才对外提供服务 |
| 7 | `internal/app/shutdown.go` | 收到退出信号后停止接收新请求，限时等待在途请求，关闭缓存和数据库，按需刷新自管的缓冲输出 |

**装配顺序和请求顺序相反。** 启动时先有 Repository，才能构造 Service 和 Handler。请求到达时先进入 Handler，再由 Service 协调一个或多个 Repository。`app` 只在装配和生命周期管理时参与，业务包不从它读取全局对象。

以用户详情里的订单分页为例，下面这条请求可以沿文件名一直追到 SQL。路径均相对 `internal/`。

```text
GET /api/v1/user/42/orders?page=2&page_size=20
  → router/v1/user/user_resource.go    匹配路径，应用模块或操作的认证策略
  → handler/v1/user/user_order.go       解析用户键、页码和每页数量
  → service/user/user_order.go          确认调用者可查看该用户的订单
    └─ 接口声明见 service/user/user_repository.go
  → repository/user/user_order.go       查询总数和当前页，应用相同的可见范围
  → repository/user/sql/orders.sql      使用长 SQL 时从这里读取查询定义
```

`service/user/user_repository.go` 是查接口签名的位置，实际执行的是注入的仓储方法。返回时由 Handler 调用 `shared/response/response.go` 输出列表、分页信息和请求 ID。

#### 按任务找文件

| 想改什么 | 先看哪里 | 同步检查 |
| --- | --- | --- |
| 改开发环境端口 | `configs/config.dev.yaml` 的 `http.address` | 变量覆盖、容器端口和反向代理 |
| 新增一个数据库连接参数 | `internal/config/database.go` | `loader.go`、`validate.go`、`providers.go`、`infra/database/database.go` 和配置用例 |
| 给用户列表新增过滤条件 | `internal/dto/user/user_filter.go` | Handler 校验、Service 允许范围、Repository 列表与计数、Swagger 和三层测试 |
| 给用户详情增加订单查询 | `internal/router/v1/user/user_resource.go` 和 `internal/handler/v1/user/` | `service/user/user_repository.go` 声明方法，`repository/user/user_order.go` 实现查询 |
| 修改独立报表的分组口径 | `internal/repository/overview/sql/source.sql` | 投影别名、`overview_response.go`、关联数据可见性、总数和稳定排序 |
| 修改公共错误提示 | `internal/shared/response/locales/` 下的中英文字典 | 若新增业务码，同步 `errcode/code.go`、响应测试、接口文档和 `docs/error-codes.md` |
| 增加一张表或视图 | `database/migrations/` 或已有结构来源 | 先确认迁移策略，再按业务归属决定是否需要 Model、接口和测试 |

**数据库文件的分工**也可以按操作区分。改连接参数看 `internal/config/database.go`，改建连逻辑看 `internal/infra/database/database.go`，改表结构看根目录 `database/`，改查询看 `internal/repository/<业务>/`。已有迁移历史时沿用该历史，不能把全量建库文件和初始迁移对同一数据库重复执行。

</details>

## 3. 架构设计与设计理念

### 3.1 Modular Monolith 与业务分包

默认采用 **Modular Monolith（模块化单体）**。应用以一个 Go 服务启动和部署，业务模块通过进程内调用协作，无需为每张表拆分微服务、独立进程和网络协议。

业务调用方向固定为 **Handler → Service → Repository**。每层按业务建立同名包，先判断一个操作服务于哪个主体，再决定文件放在哪里。例如从用户详情查看订单，查询归入用户包。没有明确单一主体的经营概览，可以建立独立的概览包。JOIN 数量和 SQL 长度不决定业务归属。

| 层 | 负责 | 边界 |
| --- | --- | --- |
| Handler | 解析 HTTP 请求、绑定并校验输入、调用 Service、写入响应 | 不直接访问数据库 |
| Service | 表达业务操作、协调依赖、定义仓储接口和事务边界 | 不编写 SQL，不依赖框架请求对象、数据库句柄或 dbgen 类型 |
| Repository | CRUD、关联读写、条件查询、统计、聚合持久化和参数化原生 SQL | 不反向依赖 Service 或 Handler |

业务可在包内按职责拆文件。没有独立职责时不创建空目录、空接口、转发层或额外的 UseCase、Query 层。

详细目录与依赖方向见 [三层业务分包](references/project.md)。

### 3.2 DTO 与 Model

DTO 参考 **FastAPI Schema** 的设计思想，独立放在 `internal/dto/<业务>/`，明确 HTTP/API 允许接收的字段、查询条件和对外返回的结构。创建、修改和响应可以分别定义类型。

sqlc 的持久化类型由 DDL 和查询生成，放在 `internal/repository/dbgen/`，无需在 `internal/model/` 复制一份。GORM 模式才在 `internal/model/` 描述表名、主键、数据库列和 NULL 语义。以示例中的 `item` 为例，`deleted_at` 参与持久化和软删除过滤，普通创建请求不会接收它。`overview` 返回分组统计结果，对外使用投影 DTO，无需同名业务表。

### 3.3 Repository 接口与事务

**消费方 Service 定义接口，Repository 提供实现。** `internal/service/item/item_repository.go` 只声明本业务需要的方法。`internal/repository/item/item_repository.go` 和同包的 `item_query.go` 提供实现。Go 通过方法集匹配接口，装配工作由 `internal/app/providers.go` 完成。

可写实体可以根据 SQL 生成完整 CRUD。一个 Repository 也可以保存同一聚合内的主记录和关联明细，或使用多表 JOIN 生成查询结果。实际开放哪些 API 取决于可靠的记录定位条件和明确的读写范围。

Service 决定哪些操作必须一起成功或失败，Infrastructure 提供 [sqlc 事务执行器](assets/data/sqlc/internal/infra/database/transaction.go.tmpl) 或 [GORM 事务执行器](assets/data/gorm/internal/infra/database/transaction.go.tmpl)。涉及多个仓储时，用同一事务句柄构造参与操作的仓储。中途失败整体回滚，提交成功后才返回成功响应。

### 3.4 Infrastructure 与 Shared

- **Infrastructure（`internal/infra/`）** 封装驱动选择、数据库连接池、日志、缓存客户端和事务执行等技术实现。具体业务 SQL 留在 Repository。
- **Shared（`internal/shared/`）** 存放语义一致、职责明确的跨业务能力，例如分页解析、响应协议和通用错误码。业务枚举、专属校验及错误定义保留在所属业务包。只有名字相似的函数不必抽成通用包。

## 4. 核心功能

| 能力 | 初始化时交付的内容 |
| --- | --- |
| SQL 分析 | 识别方言、主键和组合键、默认值、可空性、唯一约束、外键、软删除字段及视图投影 |
| Go Module 初始化 | 建立 `go.mod`、`go.sum`、启动入口、依赖装配、配置、`AGENTS.md` 和项目说明 |
| HTTP 与数据访问组合 | 初始化 Router、中间件、数据库驱动、连接池、请求上下文和服务生命周期 |
| 代码生成 | 为实际资源生成 Model、DTO、Handler、Service、Repository 和 Router，按需组织跨表查询 |
| API 基础能力 | CRUD、条件分页、排序白名单、PATCH 三态字段、统一 JSON 响应、五位业务码和多语言提示 |
| 视图和原生 SQL | 支持数据库视图、物化视图、CTE、UNION 和窗口查询。默认只读，只有可靠唯一键才生成详情 |
| 基础测试 | 各层的 `*_test.go` 从本包 `testdata/` 加载 JSON。验证参数、业务调用、SQL 绑定和异常路径 |
| 工程验证 | 格式化、依赖整理、静态检查、测试和编译。具备隔离数据库时再验证实际 SQL 与 HTTP 行为 |

进一步阅读 [SQL 约束](references/schema.md)、[CRUD 与分页](references/api.md)、[只读查询](references/queries.md)、[响应协议](references/response.md) 和 [基础设施](references/platform.md)。

## 5. 生成流程

1. **输入 SQL**。提供建表脚本、已有迁移、视图定义或只读查询，指定目标目录和已知的数据库方言。
2. **分析结构**。合并同一方言下的相关定义，区分可写实体和只读投影，识别键、约束、可见范围和业务包归属。无法从 SQL 确定的业务规则列为待确认项。
3. **解析配置**。结合用户指定的技术选型、目标项目已有约定和 Skill 默认值，确定 Go Module、驱动、路由前缀、功能开关及测试布局。
4. **生成工程**。选择所需模板，替换模块路径和业务名，补齐具体实现并注册 Router。按配置生成 Swagger、测试数据和启动文档。
5. **验证结果**。运行 `gofmt`、`go mod tidy`、`go vet ./...`、`go test ./...` 和 `go build ./...`，在含 main.go 的入口目录执行 `go build ./`。核对生成的路由与读写范围，说明实际完成的验证和仍需准备的环境。

生成项目的 README 记录本次实际输出、运行配置、启动命令和验证状态。目录树依据最终文件清单整理，关闭的功能不列为已提供。已有 README 保留人工说明。验收要求见 [测试与文档](references/verification.md)。

### 用 Goose 管理数据库迁移

新项目将建表、索引和视图拆成按依赖排序的 SQL 文件。每个文件以 `-- +goose Up` 开始，可逆时在同一文件写 `-- +goose Down`。已应用的文件保持不变，后续变更追加新版本。sqlc 直接读取迁移目录，GORM 使用迁移后的表结构。应用启动不会自动执行 Goose 或 AutoMigrate。

以 PostgreSQL 为例，在项目根目录安装和校验迁移工具。MySQL 项目把目录改为 `database/migrations/mysql`，驱动改为 `mysql`。

```bash
go install github.com/pressly/goose/v3/cmd/goose@v3.30.2
export GOOSE_MIGRATION_DIR=database/migrations/postgresql
export GOOSE_DRIVER=postgres
goose validate
```

通过运行环境注入目标库的 `GOOSE_DBSTRING`。确认连接的是可操作的数据库后，单独执行迁移步骤。

```bash
goose status
goose up
goose version
```

`goose down` 回退最近一个版本，可能删除数据。仅在可丢弃的隔离库中对可逆变更验证回退和重新升级。MySQL DDL 可能隐式提交。现有项目沿用自己的历史，外部只读库无需创建迁移。详见 [Goose 迁移规则](references/migrations.md)。

### 维护 sqlc 项目

从项目根目录运行以下命令。新项目使用 sqlc v1.31.1，已有项目使用自身锁定的版本。建议将生成文件与 SQL 一起提交，服务运行时无需安装 sqlc。

```bash
sqlc version
sqlc compile
sqlc generate
sqlc vet
sqlc diff
go test ./...
```

修改表结构时追加迁移或更新项目约定的结构来源，调整查询时修改业务包下的 SQL。对照新生成的参数、返回值和可空性更新 Repository，再用隔离数据库验证真实行为。使用测试模板时，先在隔离库准备表、视图与测试夹具，然后设置专用 `TEST_DB_DSN` 再执行 `go test -count=1 ./...`。未提供测试连接时，真实数据库用例会跳过。CI 在重新生成前运行 `sqlc diff` 可以发现遗漏提交的改动。生成命令不会替应用建库或执行迁移。

PostgreSQL 可用 RETURNING 获取生成键，MySQL 的单个自增键可用 LastInsertId。创建和更新需要回读时复用同一事务。无法推断类型的独立 SELECT 需要补充相关对象定义，具体规则见 [sqlc 生成与维护](references/sqlc.md)。

### 安装与调用

Skill 已更名为 `sql-to-go-restfulapi-scaffold`。使用旧名称安装的副本需要按新名称重新安装，并更新调用指令。

在目标项目目录安装到 Codex。需要用户级安装时追加 `-g`。

```bash
npx skills add JFeng2048/jfeng2048-dev-skills/sql-to-go-restfulapi-scaffold -a codex
```

安装后，AI Agent 会读取 [SKILL.md](SKILL.md) 中的生成规则。要复现第 2 节的输入，可以准备这两个文件。

```sql
-- schema.sql
CREATE TABLE item (
    id         BIGSERIAL PRIMARY KEY,
    name       TEXT NOT NULL UNIQUE,
    category   TEXT NOT NULL,
    deleted_at TIMESTAMPTZ
);
```

```sql
-- views.sql
CREATE VIEW category_totals AS
SELECT category AS group_key, COUNT(*) AS item_count
FROM item
WHERE deleted_at IS NULL
GROUP BY category;
```

然后向 AI Agent 提出任务。

```text
$sql-to-go-restfulapi-scaffold 读取 schema.sql 和 views.sql，
在 ./catalog 初始化 Go RESTful API 项目，使用 PostgreSQL。
为 item 生成 CRUD、分类筛选和软删除，为 category_totals 生成只读概览。
保留生产代码与测试数据的边界，生成 Swagger，并运行基础验证。
```

示例使用默认的 net/http + sqlc。需要其他组合时，可以直接指定“使用 Gin + sqlc”或“使用 net/http + GORM”。已有项目只增加接口时，会保留原有架构与路由契约。

## 6. 配置说明

### 6.1 生成选项

[defaults.yaml](assets/config/defaults.yaml) 供 AI Agent 在生成项目时参考。可以在需求中明确覆盖默认值。生成后的应用运行时无需读取 Skill 目录。

| 配置项 | 默认值 | 作用 |
| --- | --- | --- |
| `project.module` | `auto` | 从项目或用户指定的 Go Module 路径确定 |
| `project.go_version` | `"1.27"` | 新项目 Go 版本，已有项目尊重 go.mod |
| `project.logger` | `zerolog` | 新项目统一日志库，已有应用沿用原实现 |
| `logging.level` / `logging.format` / `logging.output` | `info` / `json` / `stdout` | 生成应用的日志初始配置 |
| `database.migrations` | `goose` | 项目自行管理 DDL 时生成迁移，`none` 关闭生成 |
| `project.http` | `nethttp` | 标准库 net/http 或 `gin` |
| `project.data_access` | `sqlc` | 生成期选择 `sqlc` 或 `gorm`。旧 `project.orm` 在未指定新字段时生效 |
| `api.routing.root` / `api.routing.version` | `internal/router` / `v1` | 路由目录和版本入口 |
| `api.routing.module_entry` / `api.routing.resource_file` | `router.go` / `{module}_resource.go` | 每个模块初始生成的两个文件 |
| `api.routing.split_resources` | `on_demand` | 需要独立子资源时才拆分 |
| `api.routing.preserve_existing` | `true` | 沿用已有的路径、响应及中间件行为 |
| `api.swagger_path` | `/swagger/` | 新项目的文档挂载前缀 |
| `api.health.live` / `api.health.ready` | `/health/live` / `/health/ready` | 无既有约定时的探针路径 |
| `project.layout` | `modular_monolith` | 模块化单体 |
| `architecture.group_by` | `business` | 按业务能力组织每层的包 |
| `architecture.repository_interfaces` | `consumer_service` | Service 声明消费方接口 |
| `architecture.transactions` | `reuse_outer` | 已有事务时复用外层事务 |
| `architecture.agents_md` | `true` | 生成应用根目录的开发约定 |
| `database.dialect` | `auto` | 依据输入识别 MySQL 或 PostgreSQL |
| `database.soft_delete` / `database.relationships` | `auto` / `auto` | 根据约束、注释和已有设计推导，歧义需核实 |
| `api.prefix` | `/api/v1` | API 路由前缀 |
| `api.page_size` / `api.max_page_size` | `20` / `100` | 默认和最大分页大小 |
| `api.projections.read_only` | `true` | 查询投影默认只读 |
| `api.default_language` / `api.languages` | `zh-CN` / `[zh-CN, en]` | 默认语言和可用语言 |
| `tests.data_scope` / `tests.data_dir` | `package` / `testdata` | JSON 用例随被测包存放 |

### 6.2 功能开关

| 开关 | 默认值 | 范围 |
| --- | --- | --- |
| `features.swagger` | `true` | 生成 Swagger 文档 |
| `features.swagger_ui_environments` | `[development]` | 默认仅开发环境提供 Swagger UI |
| `features.docker` | `true` | 提供 Dockerfile 和 Compose 配置 |
| `features.jwt` | `true` | 提供可选令牌工具和中间件接入点。实际登录、鉴权与授权策略由项目决定 |
| `features.redis` | `false` | 按需接入缓存基础设施 |
| `features.rbac` | `false` | 默认不配置角色和权限规则 |

### 6.3 Zerolog 日志

```yaml
logging:
  level: info
  format: json
  output: stdout
```

支持 `debug`、`info`、`warn`、`error`，输出目标为 `stdout` 或 `stderr`。本地调试可改用 `console`。通过 `LOG_LEVEL`、`LOG_FORMAT`、`LOG_OUTPUT` 覆盖配置。

请求先分配 ID，再由访问日志中间件把 Zerolog 写入请求上下文。日志中的 `request_id` 与响应头 `X-Request-ID` 保持一致。访问事件还包含 `method`、`route`、`status` 和 `duration_ms`。未匹配的路径记为 `unmatched`。日志不包含令牌、Cookie、原始请求体、查询参数、SQL 参数或数据库错误原文。

### 6.4 应用运行配置

示例应用使用 `APP_ENV=dev` 选择 `configs/config.dev.yaml`。配置按 **程序默认值 → 基础 YAML → 当前环境 YAML → 已绑定的环境变量** 依次覆盖。下面两段摘自示例中的连接池配置。

```yaml
# configs/config.yaml
database:
  dialect: postgres
  max_open: 30
  max_idle: 10
```

```yaml
# configs/config.dev.yaml
database:
  max_open: 12
```

开发环境中，`max_open` 为 12，`max_idle` 继承基线值 10。再显式绑定并设置 `DB_MAX_OPEN=16` 后，连接池上限为 16。数据库 DSN、签名密钥和缓存凭据通过运行环境或密钥服务注入，`.env.example` 仅列出变量名和使用说明。

#### 每类配置如何生效

| 配置代码 | 典型字段或变量 | 使用位置与校验重点 |
| --- | --- | --- |
| `config.go`、`loader.go` | `APP_ENV`、配置文件路径 | 选定对应环境文件。环境未知或指定的必需文件缺失时报告错误，避免意外连接其他环境 |
| `http.go` | `address`、`read_timeout`、`write_timeout`、`idle_timeout`、`max_body_bytes`、`shutdown_timeout` | `app/server.go` 设置 HTTP 时限，`middleware/http.go` 限制请求体，`app/shutdown.go` 使用退出期限 |
| `database.go` | `dialect`、`DB_DSN`、`max_open`、`max_idle`、`lifetime`、`ping_timeout` | `providers.go` 映射为 [sqlc](assets/data/sqlc/internal/infra/database/database.go.tmpl) 或 [GORM](assets/data/gorm/internal/infra/database/database.go.tmpl) 的 database.Config。驱动必须受支持，连接串非空，时限有效，`0 ≤ max_idle ≤ max_open` 且 `max_open > 0` |
| `logger.go` | `level`、`format`、`output` | `infra/logger` 初始化日志，访问日志与慢查询日志共用脱敏策略 |
| `api.go` | `prefix`、`page_size`、`max_page_size`、`default_language`、`languages`、`swagger_ui` | 路由、分页器、响应器与文档入口分别消费。默认页大小为正且不超过上限，默认语言有完整字典 |
| `auth.go` | `issuer`、`audience`、`access_ttl`、`JWT_SECRET` | 启用 JWT 时检查签发方、受众、密钥与期限。缺少必要配置时拒绝启动受保护服务 |
| `cache.go` | `address`、`CACHE_PASSWORD`、`timeout` | 仅在启用缓存时构造客户端。按应用是否依赖缓存决定就绪检查策略 |
| `middleware.go` | `trusted_proxies`、`allowed_origins`、`rate_limit` | 全局或模块中间件使用。按实际部署配置可信代理、跨域来源和限流范围 |

上表列出可用的配置拆分方式，具体类型和字段以目标项目的 `internal/config/` 为准。示例中日志级别、中间件和 JWT 配置没有拆成单独文件。

## 7. 职责边界与限制

这个 Skill 可以理解为**面向 Go RESTful API 的增强版 `go mod init`**。它负责把 SQL 和明确的工程要求转成可编译、可启动、便于继续开发的项目起点。交付重点是工程结构、基础设施、基础代码和验证结果。

完整的业务开发 Agent 还需要处理以下工作，这些都超出了当前 Skill 的初始化范围。

- 根据复杂 PRD 推导业务流程、状态机以及 PRD 与 SQL 之间的业务映射。
- 决定哪些业务功能应保留、裁剪或下线，持续开发和迭代业务功能。
- 实现项目专属的登录、鉴权、RBAC、数据权限及组织隔离策略。
- 清理既有项目的冗余代码、全面重构或长期维护工程。

这些后续工作计划由独立的**业务开发 Skill** 和**项目维护 Skill** 分别承担。当前 Skill 可以独立完成初始化，不依赖这些后续工具。
