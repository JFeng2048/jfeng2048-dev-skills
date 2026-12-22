# SQL 生成 Go REST API

根据 MySQL、PostgreSQL 的建表语句、视图或查询 SQL，创建或增量维护 Go API。默认采用 Gin、GORM 和模块化单体架构。业务代码只有三层，调用顺序为 **Handler → Service → Repository**。

## 一、生成的项目结构

下面展示**使用 Skill 生成的 Go 应用**。示例中，`user` 提供增删改查和关联读取，`overview` 提供独立的只读统计。实际业务名取自目标项目。

- `[选]` 表示有对应需求才生成。标在目录上时，整个目录都可选。
- `[拆]` 表示相关逻辑可以先放在同包已有文件中，职责增多后再拆分。
- 文件名是新项目的组织示例，已有项目沿用原有命名。可直接复用的文件见 [通用模板](assets/templates/) 和 [只读查询示例](assets/patterns/readonly/internal/)，其余由 Skill 根据需求生成。

[启动顺序](#应用如何启动和退出) · [配置文件](#配置放在哪里) · [按任务找文件](#按任务找文件) · [业务分包规则](#二业务包归属规则) · [安装与使用](#八安装和使用)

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
│   ├── router/                              # HTTP 入口和路由装配
│   │   ├── router.go                        # 创建 Gin 引擎，注册全局中间件、健康检查与版本组
│   │   ├── health.go                        # 注册存活和就绪端点，绑定探活 Handler
│   │   ├── swagger.go                       # [选] 按环境和权限挂载 Swagger UI
│   │   └── v1/                              # 第一版业务路由
│   │       ├── register.go                  # 统一注册各业务路由组与鉴权策略
│   │       ├── user.go                      # 绑定用户 CRUD、列表及用户订单查询
│   │       └── overview.go                  # 绑定只读概览 GET，不注册写入方法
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
│   │   │   ├── logger.go                    # 初始化日志器、输出和退出时的刷新操作
│   │   │   └── gorm.go                      # [选] 将慢查询和数据库错误接入脱敏日志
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
│   ├── schema/                              # [选] 新建项目的表、索引和视图定义
│   │   ├── mysql/                           # 目标为 MySQL 时保留
│   │   │   ├── schema.sql                   # MySQL 表结构、约束和索引
│   │   │   └── views.sql                    # [选] MySQL 视图定义
│   │   └── postgresql/                      # 目标为 PostgreSQL 时保留
│   │       ├── schema.sql                   # PostgreSQL 表结构、约束和索引
│   │       └── views.sql                    # [选] 普通视图或物化视图定义
│   ├── migrations/                          # [选] 已采用版本化迁移时沿用项目命名
│   │   ├── mysql/                           # MySQL 迁移示例
│   │   │   ├── 0001_init.up.sql             # 向前应用变更
│   │   │   └── 0001_init.down.sql           # 可安全回退时提供的逆向变更
│   │   └── postgresql/                      # PostgreSQL 迁移示例
│   │       ├── 0001_init.up.sql             # 向前应用变更
│   │       └── 0001_init.down.sql           # 可安全回退时提供的逆向变更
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
│   │   ├── transaction_test.go              # 多表写入、事务内回读和失败回滚
│   │   ├── overview_test.go                 # 视图过滤、聚合计数和分页顺序
│   │   └── testdata/                        # 集成测试场景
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

### 应用如何启动和退出

从 `main.go` 开始，按下表查找每个阶段的入口。启动失败时，先查看失败发生在哪一步，再检查该步骤已创建的资源是否释放。

| 顺序 | 入口文件 | 要看清的问题 |
| --- | --- | --- |
| 1 | `cmd/api/main.go` | 进程从哪里开始，如何把退出信号交给应用，启动错误如何影响退出码 |
| 2 | `internal/app/app.go` | 应用拥有哪些资源，谁负责启动、关闭和释放它们 |
| 3 | `internal/app/bootstrap.go` | 先调用 `config` 加载并校验配置，再初始化日志、数据库和已启用的依赖。后续初始化失败时释放已打开的资源 |
| 4 | `internal/app/providers.go` | 用数据库句柄构造 Repository，将其注入 Service，再将 Service 注入 Handler。需要跨仓储事务时，在这里绑定同一事务下的仓储构造函数 |
| 5 | `internal/router/router.go` 和 `internal/router/v1/register.go` | 注册全局中间件、健康检查、API 版本组，再由各业务路由文件绑定 Handler 方法 |
| 6 | `internal/app/server.go` | 将路由引擎交给 HTTP Server，应用监听地址和超时。必要依赖就绪后才对外提供服务 |
| 7 | `internal/app/shutdown.go` | 收到退出信号后停止接收新请求，限时等待在途请求，关闭缓存和数据库，最后刷新日志 |

**装配顺序和请求顺序相反。** 启动时先有 Repository，才能构造 Service 和 Handler。请求到达时先进入 Handler，再由 Service 协调一个或多个 Repository。`app` 只在装配和生命周期管理时参与，业务包不从它读取全局对象。

以用户详情里的订单分页为例，下面这条请求可以沿文件名一直追到 SQL。路径均相对 `internal/`。

```text
GET /api/v1/user/42/orders?page=2&page_size=20
  → router/v1/user.go                  匹配路径，应用路由组的认证策略
  → handler/v1/user/user_order.go       解析用户键、页码和每页数量
  → service/user/user_order.go          确认调用者可查看该用户的订单
    └─ 接口声明见 service/user/user_repository.go
  → repository/user/user_order.go       查询总数和当前页，应用相同的可见范围
  → repository/user/sql/orders.sql      使用长 SQL 时从这里读取查询定义
```

`service/user/user_repository.go` 是查接口签名的位置，实际执行的是注入的仓储方法。返回时由 Handler 调用 `shared/response/response.go` 输出列表、分页信息和请求 ID。

### 配置放在哪里

| 位置 | 存放内容 | 什么时候修改 |
| --- | --- | --- |
| `internal/config/` | Go 配置类型、默认值、加载、环境变量绑定和合法性检查 | 增加配置字段、改变解析方式或增加校验 |
| `configs/config.yaml` | 所有环境共用的非敏感配置值 | 修改全项目默认行为 |
| `configs/config.<环境>.yaml` | 该环境与基线不同的配置值 | 仅修改开发、测试、预发布或生产环境的行为 |
| `.env.example` | 部署前应提供的变量名、用途及无敏感信息的示例 | 新增环境变量或变更部署要求 |
| `internal/app/providers.go` | 将配置转换成各组件所需的初始化参数 | 新增组件，或已有组件需要新的配置值 |
| `internal/infra/` | 接收初始化参数，创建连接池、日志器等技术组件 | 改变驱动行为、连接管理或技术实现 |

[Skill 的 defaults.yaml](assets/config/defaults.yaml) 只控制生成时的选择。应用启动时由自己的 `internal/config/loader.go` 加载配置，不需要访问技能目录。

#### 加载顺序与覆盖示例

下面用 `APP_ENV=dev` 举例。配置片段只展示覆盖关系，键名和变量名以实际项目为准。加载器先决定环境，再按 **程序默认值 → 基础 YAML → 当前环境 YAML → 显式绑定的环境变量** 合并。同一个键由后面的值覆盖，未覆盖的键保留原值。合并后统一校验，再初始化连接池等资源。

```yaml
# configs/config.yaml
http:
  address: ":8080"
  read_timeout: 10s
  write_timeout: 15s
  shutdown_timeout: 10s
database:
  dialect: postgres
  max_open: 30
  max_idle: 10
  lifetime: 30m
  ping_timeout: 3s
logger:
  level: info
api:
  prefix: /api/v1
  page_size: 20
  max_page_size: 100
  default_language: zh-CN
  languages: [zh-CN, en]
  swagger_ui: false
```

```yaml
# configs/config.dev.yaml
database:
  max_open: 12
logger:
  level: debug
api:
  swagger_ui: true
```

如果 `loader.go` 将 `DB_MAX_OPEN` 绑定到 `database.max_open`，开发环境再设置 `DB_MAX_OPEN=16`，最终连接池上限为 **16**。未覆盖的 `max_idle` 仍为 **10**。若改成 `DB_MAX_OPEN=8`，空闲连接上限超过总连接上限，应用应在启动时给出明确的配置错误。

对应的 `.env.example` 可以这样写。空值提醒部署人员通过运行环境或密钥服务提供实际值。

```dotenv
APP_ENV=dev
DB_MAX_OPEN=16
DB_DSN=
# 启用 JWT 时提供
JWT_SECRET=
# 启用需要认证的缓存时提供
CACHE_PASSWORD=
```

`.env.example` 只是变量清单。运行环境需要实际注入变量，或由项目明确加载本地环境文件。数据库 DSN、JWT 签名密钥和缓存凭据不写进受版本控制的 YAML，也不输出到日志。

#### 每类配置如何生效

| 配置代码 | 典型字段或变量 | 使用位置与校验重点 |
| --- | --- | --- |
| `config.go`、`loader.go` | `APP_ENV`、配置文件路径 | 选定对应环境文件。环境未知或指定的必需文件缺失时报告错误，避免意外连接其他环境 |
| `http.go` | `address`、`read_timeout`、`write_timeout`、`idle_timeout`、`max_body_bytes`、`shutdown_timeout` | `app/server.go` 设置 HTTP 时限，`middleware/http.go` 限制请求体，`app/shutdown.go` 使用退出期限 |
| `database.go` | `dialect`、`DB_DSN`、`max_open`、`max_idle`、`lifetime`、`ping_timeout` | `providers.go` 映射为 [database.Config](assets/templates/internal/infra/database/database.go.tmpl)。驱动必须受支持，连接串非空，时限有效，`0 ≤ max_idle ≤ max_open` 且 `max_open > 0` |
| `logger.go` | `level`、`format`、`output` | `infra/logger` 初始化日志，访问日志与慢查询日志共用脱敏策略 |
| `api.go` | `prefix`、`page_size`、`max_page_size`、`default_language`、`languages`、`swagger_ui` | 路由、分页器、响应器与文档入口分别消费。默认页大小为正且不超过上限，默认语言有完整字典 |
| `auth.go` | `issuer`、`audience`、`access_ttl`、`JWT_SECRET` | 启用 JWT 时检查签发方、受众、密钥与期限。缺少必要配置时拒绝启动受保护服务 |
| `cache.go` | `address`、`CACHE_PASSWORD`、`timeout` | 仅在启用缓存时构造客户端。按应用是否依赖缓存决定就绪检查策略 |
| `middleware.go` | `trusted_proxies`、`allowed_origins`、`rate_limit` | 全局或路由组中间件使用。按实际部署配置可信代理、跨域来源和限流范围 |

### 按任务找文件

| 想改什么 | 先看哪里 | 同步检查 |
| --- | --- | --- |
| 改开发环境端口 | `configs/config.dev.yaml` 的 `http.address` | 变量覆盖、容器端口和反向代理 |
| 新增一个数据库连接参数 | `internal/config/database.go` | `loader.go`、`validate.go`、`providers.go`、`infra/database/database.go` 和配置用例 |
| 给用户列表新增过滤条件 | `internal/dto/user/user_filter.go` | Handler 校验、Service 允许范围、Repository 列表与计数、Swagger 和三层测试 |
| 给用户详情增加订单查询 | `internal/router/v1/user.go` 和 `internal/handler/v1/user/` | `service/user/user_repository.go` 声明方法，`repository/user/user_order.go` 实现查询 |
| 修改独立报表的分组口径 | `internal/repository/overview/sql/source.sql` | 投影别名、`overview_response.go`、关联数据可见性、总数和稳定排序 |
| 修改公共错误提示 | `internal/shared/response/locales/` 下的中英文字典 | 若新增业务码，同步 `errcode/code.go`、响应测试、接口文档和 `docs/error-codes.md` |
| 增加一张表或视图 | `database/schema/` 或现有 `database/migrations/` | 先确认迁移策略，再按业务归属决定是否需要 Model、接口和测试 |

**数据库文件的分工**也可以按操作区分。改连接参数看 `internal/config/database.go`，改建连逻辑看 `internal/infra/database/database.go`，改表结构看根目录 `database/`，改查询看 `internal/repository/<业务>/`。已有迁移历史时沿用该历史，不能把全量建库文件和初始迁移对同一数据库重复执行。

## 二、业务包归属规则

先看调用者要查看或修改什么，再决定在哪个包实现。表的数量、SQL 长度和视图名称都不能单独决定归属。

| 需求 | 代码归属 |
| --- | --- |
| 在用户详情页查询该用户的订单 | `user` 包，可在 `repository/user/user_order.go` 中实现 |
| 在订单列表中筛选下单人 | `order` 包，用户信息是筛选条件 |
| 改用视图加速已有列表 | 保留原业务包和接口，替换仓储查询 |
| 经营概览汇总多个独立业务 | 按用途新建 `overview` 包，沿用同样的三层结构 |
| 查询只有投影，没有对应的实体表 | 使用结果 DTO，不为它虚构表、Model 或写接口 |

复杂度增加时优先在包内拆文件。`*_query.go`、`*_statistics.go` 和 `*_scope.go` 都可以给同一个 Repository 增加方法。默认不单独创建 `usecase/`、`query/`、`domain/` 或统一接口目录。详见 [分包与依赖规则](references/project.md)。

## 三、三层职责与依赖

| 位置 | 负责 | 边界 |
| --- | --- | --- |
| Handler | HTTP 参数绑定与校验、调用 Service、转换响应 | 不直接访问 Repository 或数据库 |
| Service | 业务校验、资源授权、跨仓储协作和事务范围 | 在本包声明小接口，不传递 Gin 或 GORM 对象，不写 SQL |
| Repository | 加载和保存实体或聚合、条件分页、JOIN、统计和原生 SQL | 不反向引用 Service 或 Handler，不编排业务流程 |
| DTO | 请求、筛选、响应和只读投影 | 接口与实现引用相同的具名类型，避免跨层重复定义 |
| Model | 按数据库实际表名、字段、类型和键进行映射 | 避免将整个数据库对象直接返回给客户端 |

`service/user/user_repository.go` 声明接口，`repository/user/user_repository.go` 提供具体类型和方法。前者可以只需要后者的一部分能力。一个 Service 可以消费多个仓储，不要求它们同名。`internal/app` 用构造函数注入实现。

**infra** 放可脱离具体业务复用的技术实现，包括数据库连接、事务执行、日志和缓存客户端。**shared** 放跨业务语义一致的公共能力，包括响应协议、通用错误码、分页和校验。业务规则、专属错误、枚举与缓存策略留在业务包。避免创建没有明确职责的 `utils`、`helper`、`common`、`base` 等集中目录。

## 四、SQL 与接口生成规则

### 可写实体

根据主键、默认值、生成列、可空性、唯一键、CHECK、注释和关联关系确定接口能力。默认支持创建、详情、部分修改、删除、条件分页。复合主键使用全部键值。缺少可靠定位条件时不生成可能误改多行的接口。

- 创建操作保留数据库默认值。PATCH 区分未提交、显式 null、0 和 false。
- 识别软删除的存活条件和删除写入值，详情、修改、列表、计数、JOIN 和原生 SQL 均遵守可见范围。普通状态字段不能直接推断为删除标记。
- 区分物理外键和有证据的业务关联。写入时校验引用和数据权限。软删除不会触发数据库 ON DELETE，级联、限制删除或置空按明确业务规则执行。

### 视图和复杂 SQL

支持普通视图、替换视图、目标引擎支持的物化视图，以及 SELECT、CTE、UNION、窗口函数和聚合查询。对完整语句做只读检查，默认生成 **GET 列表**。仅在结果具有可靠唯一键时增加 GET 详情。不会因视图可更新而自动开放写接口，也不会在读取时自动刷新物化视图。

- 聚合前先过滤无权访问和已删除的源行，聚合后按最终结果行计数。排序使用白名单并追加稳定的平局条件。
- 简单查询可使用 GORM，长 SQL 放在仓储包内的 `sql/`，用 `go:embed` 嵌入。所有参数值通过驱动绑定，客户端不能提交 SQL 片段。
- MySQL 与 PostgreSQL 共享业务代码及可移植的 Repository。按配置选择驱动，只有出现方言差异才拆分对应的 SQL 或实现。

进一步阅读 [数据库约束](references/schema.md)、[CRUD 与条件查询](references/api.md)、[只读 SQL 指南](references/queries.md) 和 [三层只读示例](assets/patterns/readonly/internal/)。

## 五、事务规则

一个 Repository 可以在同一持久化边界内保存主记录和关联明细。跨多个仓储的操作由 Service 确定事务范围。使用 [事务执行器](assets/templates/internal/infra/database/transaction.go.tmpl) 从同一个事务句柄构造参与本次操作的仓储。

事务内的关联校验、写入和回读都使用这些仓储。任一步失败返回错误并整体回滚，提交成功才响应。已有外层事务时不能使用根连接另开独立事务。跨不同数据库实例或外部系统时需要单独设计一致性策略。

## 六、响应和测试规则

HTTP 按实际状态返回。JSON 中使用五位业务码，前三位表示 HTTP 状态，后两位细分原因。例如 HTTP 200 对应 20000，HTTP 201 对应 20100，HTTP 403 对应 40300。按 Accept-Language 翻译提示，保留稳定的机器字段和请求 ID。数据库异常不能直接暴露给客户端。详见 [响应协议](references/response.md) 与 [基础设施和认证](references/platform.md)。

每一层的测试和 JSON 用例放在被测包目录内。即使三层都有 `list.json`，各自的测试也只读取自己包下的文件。

```go
cases := testutil.LoadCases[ListCase](t, "list.json")
```

| 测试位置 | 默认验证内容 |
| --- | --- |
| Handler | HTTP 状态、业务码、响应结构、语言和读写路由边界 |
| Service | 业务规则、依赖调用、拒绝路径和事务协调 |
| Repository | 参数绑定、SQL、过滤、投影和分页 |
| integration / e2e | 真实约束、跨仓储回滚和完整请求流程 |

公共测试工具提供 [JSON 加载方法](assets/templates/test/testutil/loader.go.tmpl)，可以按需增加测试库和 HTTP 请求辅助函数。跨包共享的数据库夹具按引擎维护。完整构建和 Swagger 验收见 [测试与文档](references/verification.md)。

## 七、持续开发和已有项目

新项目在根目录生成 [AGENTS.md](assets/templates/AGENTS.md.tmpl)，记录当前项目的分包、数据访问、事务、测试和文档约定。已有项目按变更范围增量合并。保留既有路由、测试、配置和手写业务逻辑，避免重复注册。旧项目无需为新增一个接口整体搬迁。涉及删除字段、重命名、收窄类型等变更时先说明影响。

## 八、安装和使用

在目标项目目录安装到 Codex。需要用户级安装时追加 `-g`。

```bash
npx skills add JFeng2048/jfeng2048-dev-skills/sql-to-gin-restfulapi-scaffold -a codex
```

**从建表语句创建项目**

```text
$sql-to-gin-restfulapi-scaffold 根据 schema.sql 和设计文档生成可运行的 Go API。
识别软删除和关联约束，生成条件分页、Swagger、包内测试和 AGENTS.md。
```

**在已有业务中追加查询**

```text
$sql-to-gin-restfulapi-scaffold 根据查询文件，在用户详情中增加订单分页。
沿用用户业务包和现有权限规则，不改变已有 CRUD 接口。
```

**只生成独立报表**

```text
$sql-to-gin-restfulapi-scaffold 根据 overview.sql 生成独立概览的只读接口。
支持分组过滤和稳定分页，验证总数与结果一致，不创建写接口。
```

技能入口见 [SKILL.md](SKILL.md)，新项目默认选项见 [defaults.yaml](assets/config/defaults.yaml)。以上示例帮助说明代码归属，表名、业务名、字段和数据库配置均由目标项目决定。
