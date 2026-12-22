# SQL 生成 Go REST API

根据 MySQL、PostgreSQL 的建表语句、视图或查询 SQL，创建或增量维护 Go API。默认采用 Gin、GORM 和模块化单体架构。业务代码只有三层，调用顺序为 **Handler → Service → Repository**。

## 一、生成的项目结构

下面是生成后的应用目录。示例用 `user` 表示已有业务，用 `overview` 表示没有单一业务主体的独立报表。实际包名来自目标项目。只有一个业务时就生成这一组包，未使用的能力不建空目录。

```text
project/
├── AGENTS.md                         # 后续开发遵循的项目约定
├── README.md                         # 配置、初始化、启动和验收命令
├── go.mod
├── go.sum
├── .gitignore
├── .env.example
├── cmd/
│   └── api/
│       └── main.go                   # 启动入口与退出信号
├── internal/
│   ├── app/                          # 依赖装配和应用生命周期
│   ├── config/                       # 配置加载、结构和校验
│   ├── router/
│   │   └── v1/                       # 路由组、版本、权限和注册
│   ├── middleware/                   # 请求追踪、日志、认证、异常恢复
│   ├── handler/
│   │   └── v1/
│   │       ├── user/
│   │       │   ├── user_handler.go
│   │       │   ├── user_handler_test.go
│   │       │   └── testdata/
│   │       │       └── list.json
│   │       └── overview/             # 同样的分包方式，仅注册读取接口
│   ├── service/
│   │   ├── user/
│   │   │   ├── user_service.go       # 对外业务方法、规则和事务编排
│   │   │   ├── user_repository.go    # 本业务需要的仓储接口
│   │   │   ├── user_service_test.go
│   │   │   └── testdata/
│   │   │       ├── create.json
│   │   │       └── list.json
│   │   └── overview/
│   ├── repository/
│   │   ├── user/
│   │   │   ├── user_repository.go    # 实体或聚合的持久化实现
│   │   │   ├── user_order.go         # 从用户角度查询订单，按需拆分
│   │   │   ├── user_query.go         # 列表、筛选和关联查询
│   │   │   ├── user_repository_test.go
│   │   │   └── testdata/
│   │   │       └── list.json
│   │   └── overview/
│   │       ├── overview_repository.go
│   │       ├── overview_query.go
│   │       ├── sql/
│   │       │   └── summary.sql       # 较长的静态查询
│   │       ├── overview_repository_test.go
│   │       └── testdata/
│   ├── dto/
│   │   ├── user/
│   │   │   ├── user_request.go
│   │   │   ├── user_response.go
│   │   │   └── user_filter.go
│   │   └── overview/                 # 查询条件与结果投影
│   ├── model/                        # 实际表的 GORM 映射
│   ├── infra/
│   │   ├── database/
│   │   │   ├── database.go           # 驱动选择、连接池、连通性检查
│   │   │   └── transaction.go        # 可复用的事务执行器
│   │   ├── logger/
│   │   └── cache/                    # 按需启用
│   └── shared/
│       ├── auth/
│       ├── errcode/
│       ├── pagination/
│       ├── patch/
│       └── response/
│           └── locales/              # 响应及校验提示的语言资源
├── api/                              # docs.go、swagger.json、swagger.yaml
├── configs/                          # 可公开的环境配置
├── database/                         # 按引擎组织的结构或迁移
├── test/
│   ├── testutil/                     # 各包共用的测试加载器
│   ├── fixtures/                     # 隔离数据库的初始数据
│   ├── integration/
│   │   └── testdata/
│   └── e2e/
│       └── testdata/
├── deployments/                      # 部署文件
└── docs/                             # 架构、开发、接口和错误码说明
```

以用户订单查询为例，一次请求依次经过 `handler/v1/user`、`service/user`、`repository/user`。Service 声明需要的读取方法，Repository 在 `user_order.go` 中实现 JOIN。查询用了两张表，业务主体仍是用户。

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

公共测试工具只提供 [加载方法](assets/templates/test/testutil/loader.go.tmpl)。跨包共享的数据库夹具按引擎维护。完整构建和 Swagger 验收见 [测试与文档](references/verification.md)。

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
