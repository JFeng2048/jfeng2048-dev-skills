# sqlc 生成与增量维护

## 先确定输入和工具

只在选择 sqlc 时执行。新项目默认 Go 1.27、sqlc v1.31.1、`database/sql`。已有项目复用 sqlc.yaml、生成包、驱动和已锁定版本。检查 `sqlc version`，缺少 CLI 时可将官方发行包校验后解压到临时目录，或用 `go install github.com/sqlc-dev/sqlc/cmd/sqlc@v1.31.1` 安装至临时 GOBIN。记录实际版本。CLI 是开发工具，不加入应用运行时依赖。使用本地分析，不上传 SQL、配置或凭据。

1. 先依 [数据库语义](schema.md) 和 [只读查询](queries.md) 确认目标方言、对象、读写权限和业务包。按 [迁移规则](migrations.md) 选择结构来源。新建项目的 schema 默认指向 `database/migrations/<方言>/`，使用 Goose 的 Up 段。关闭迁移时按实际结构文件覆盖此路径。按文件名字典序保证先表后视图，避免重复加载全量快照与迁移。不要包含种子数据或业务查询，不执行用户 DDL。
2. 将 [配置模板](../assets/data/sqlc/sqlc.yaml.tmpl) 渲染到项目根 sqlc.yaml。每个有查询的业务在 queries 下列一次实际目录，替换 {{BUSINESS}}。生成后对照 sqlc.yaml 确认 queries 指向 `internal/repository/<业务>/sql/`，out 为 `internal/repository/dbgen`。同一个输出包内 SQL 文件基名、查询方法名和 Go 类型名不能碰撞。使用业务名限定，例如 `<业务>.sql` 和 `<业务>_query.sql`。查询文件只包含已命名的静态语句。
3. {{DIALECT}} 使用实际目录名，{{ENGINE}} 使用下表的 sqlc 值。只合入 [sqlc 基础设施](../assets/data/sqlc/internal/)，在 database.go 和 errors.go 中同时裁剪未选驱动的 import、分支、错误类型。app 调用 `database.Open(ctx, cfg)`，把 pool.PingContext 传给就绪探针，退出时关闭池。无事务、约束分类或 int32 分页需求时裁剪相应文件及引用。
4. 每次调整源文件先运行 `sqlc compile`、`sqlc generate`，再读实际生成的 DBTX、Queries、Params、Row、模型及返回类型，最后适配 Go 调用方。生成失败先修源文件。禁止手写或修补 dbgen，禁止为通过生成把未知类型一律改成 string 或 any。

| 模板项 | PostgreSQL | MySQL |
| --- | --- | --- |
| engine / 默认迁移子目录 | postgresql / postgresql | mysql / mysql |
| database/sql 驱动 | github.com/jackc/pgx/v5/stdlib，pgx | github.com/go-sql-driver/mysql，mysql，时间列配置 parseTime=true 及 loc |
| {{CREATE_MODE}} 和 {{RETURNING}}，仅限示例自增键 | `one` 和 ` RETURNING id` | `execlastid` 和空串 |
| {{SET_NOTE}}，示例 int64 存在标志 | `sqlc.arg(set_note)::bigint` | `CAST(sqlc.arg(set_note) AS SIGNED)` |
| {{PAGINATION}}，示例生成 Limit 和 Offset | `LIMIT sqlc.arg('limit') OFFSET sqlc.arg('offset')` | `LIMIT ? OFFSET ?` |

默认每个项目只生成一个方言。明确需要双引擎时，为每种引擎设置独立 sql 条目、schema、查询路径和输出包（如 dbgen/pg、dbgen/my）。仅在对应 Repository 内适配不同的生成类型，app 在启动时按校验后的方言装配。共用 Service 接口、DTO、路由和业务逻辑，禁止用 PostgreSQL 生成代码直接切换 MySQL DSN。

## 选取业务模板

以下均为可改写的参考形状。将 resource 替换为业务包及文件前缀，{{Resource}} 替换为导出名，{{MODULE}} 来自 go.mod。实体、列、路径、类型和测试按输入重写。模板中的标识符只来自已审核的 schema。运行时只绑定参数。

- 每个业务把 [构造器](../assets/data/sqlc/patterns/resource_repository.go.tmpl) 合入 `internal/repository/<业务>/<业务>_repository.go`。传入 pool 或 tx，仓储持有 dbgen.New(db)。不要在 Service、Handler、DTO、infra 或公共包引用 dbgen。生成的模型只供持久化使用，不重复创建 internal/model。显式映射安全响应，保持 NULL、定点精度和 ID 范围。
- **可写实体**。按 [CRUD SQL](../assets/data/sqlc/patterns/crud/resource.sql.tmpl) 生成 `sql/<业务>.sql`，将 {{TABLE}} 替换为限定表名。示例只适用于有符号自增 bigint id、非空 label、可空 note 和可空时间戳 deleted_at。按 [DTO](../assets/data/sqlc/patterns/crud/resource_dto.go.tmpl)、[读写](../assets/data/sqlc/patterns/crud/resource_write.go.tmpl) 和 [列表](../assets/data/sqlc/patterns/crud/resource_query.go.tmpl) 适配真实列。读写方法可并入构造器文件，列表放同包 *_query.go。对接消费方小接口和 [HTTP 规则](api.md)。
- **只读投影**。沿用只读模式的 DTO、Service、Handler 和 Resource，删去 GORM 标签，替换整个 GORM 仓储及其测试。按 [投影 SQL](../assets/data/sqlc/patterns/readonly/resource_query.sql.tmpl) 和 [查询实现](../assets/data/sqlc/patterns/readonly/resource_query.go.tmpl) 生成 count 与 list。{{SOURCE}} 示例为已定义的视图名，group_key 唯一，item_count 为非负计数。独立 SELECT 可改为具名 CTE 或可解析的派生表，保留源绑定、可见性与聚合语义。最小值默认 0 只适用于非负计数。
- **分析器限制**。只有独立 SELECT 时先查已有 schema 和明确的结果元数据。缺失类型时索取最小对象定义，不伪造 DDL。方言扩展不能被 sqlc 分析且能确认结果类型时，说明限制并在同包对该条查询使用参数化 database/sql，绑定同一事务，验证真实结果。不得无提示整体切换 GORM、创建空生成包或宣称这条查询已由 sqlc 验证。

## 写入与分页

- `:one` 用于唯一读取或 RETURNING，`:many` 用于列表，`:execrows` 判断实际删除。MySQL 仅在确认单个自增键可用 int64 表达时用 `:execlastid`。应用生成键、自然键、复合键使用实际键回读。不得用 MAX(id)。按列选择使用默认值的 INSERT，不能以 NULL 代表未传。
- Service 在写入前拒绝空 PATCH、非空列 null 和越权字段。可空更新同时绑定存在标记和可空值，不能用 COALESCE 吞掉显式 null。MySQL 同值更新可返回 0，按相同可见条件在事务内回读。乐观锁失败需单独判断版本冲突。软删除和作用域在每条 SQL 明写，包含关联、count 和写回读取。没有软删除时按策略改为受完整键约束的 DELETE。
- Service 用 [事务执行器](../assets/data/sqlc/internal/infra/database/transaction.go.tmpl) 包住写入与回读、外键检查、锁和跨表操作。沿用 [Stores 装配](project.md#事务所有权)，app 的 bind 参数为 `tx *sql.Tx`，所有仓储使用 NewRepository(tx)，已有 Queries 也可 WithTx(tx)。内层只用传入实例，回调失败或 panic 回滚，提交失败不能返回成功。仓储将不可见记录的 `sql.ErrNoRows` 转成项目已有的未找到错误（40400），不要在 HTTP 层识别驱动错误。处理 [驱动错误](../assets/data/sqlc/internal/infra/database/errors.go.tmpl) 和提交错误，按操作把唯一、引用和检查冲突映射到已有业务错误。非事务写入也调用 Classify。错误原文不得外发。
- count 和 list 静态语句分别声明相同过滤。示例 COALESCE 仅适用于非空列，其他情况使用显式开关或具名查询分支。文本模糊查按 [API 过滤约定](api.md#条件查询) 转义通配符，例如先转义 ! 再转义 % 和 _，SQL 显式使用 ESCAPE '!'。动态排序用白名单选择固定 SQL，追加唯一平局键。核实 MySQL 每个 ? 和 PostgreSQL 参数实际顺序。生成 int32 时使用 [Bounds](../assets/data/sqlc/internal/shared/pagination/bounds.go.tmpl)，在 Handler 将 pagination.ErrInvalid 映射 40001。避免大偏移静默截断。

## 验收与后续修改

将各仓储测试写到对应业务包的 <业务>_repository_test.go 和同级 testdata/。用 [真实库测试](../assets/data/sqlc/patterns/crud/resource_repository_test.go.tmpl) 和 [用例](../assets/data/sqlc/patterns/crud/testdata/write.json) 适配目标表。只读仓储适配 [投影测试](../assets/data/sqlc/patterns/readonly/resource_repository_test.go.tmpl) 和 [分页用例](../assets/data/sqlc/patterns/readonly/testdata/list.json)，直接调用 List 检查绑定、投影和总数。[示例种子](../assets/data/sqlc/patterns/readonly/seed.sql.tmpl) 对应按 label 统计有效记录的视图，按实际表和约束调整后放 test/fixtures/<方言>/，只在隔离测试库准备阶段加载一次，禁止放入 sqlc 的 queries 或 schema。运行 [验证清单](verification.md)。保留 sqlc.yaml、schema、业务 SQL 与生成文件，在应用 README 和 AGENTS.md 记录所选驱动、工具版本、来源路径、生成命令和禁止手改的范围。已有项目遵循原产物跟踪约定。删除或更名查询后，对照新生成清单处理仅属于本次变更的遗留文件，不得清空包含手写代码的目录。
