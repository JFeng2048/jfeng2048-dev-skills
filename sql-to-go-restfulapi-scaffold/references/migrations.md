# Goose SQL 迁移

## 选择结构来源

- 先检查项目是否管理目标数据库、已有迁移历史、部署命令和数据库方言。新项目有明确建库 DDL 且由本项目管理时，默认选 Goose（`github.com/pressly/goose/v3`），sqlc 和 GORM 共用同一套迁移约定。已有项目沿用原工具和版本，不改写已应用文件、不重编号、不为已有库重放初始 DDL。接管非空库需要先核对实际结构及迁移基线，不能直接标记版本。
- 只有 SELECT、读取外部库或 `database.migrations: none` 时，不生成空迁移、虚构表或执行命令。sqlc 按需读取已有迁移、确认过的 `database/schema/<方言>/` 或已有结构文件，覆盖 sqlc.yaml 的 schema。不要同时输入全量快照及其建表迁移。
- Goose 作为独立 CLI 使用。复用项目锁定版本，新项目可用已验证的 v3.30.2。记录安装方式和版本，例如 `go install github.com/pressly/goose/v3/cmd/goose@v3.30.2`。应用不引入 Goose 运行时依赖，不在启动、请求或测试初始化时隐式执行迁移或 GORM AutoMigrate。生成代码与读取 SQL 均不授权操作现有数据库。

## 从 DDL 到文件

1. 新项目按 [SQL 模板](../assets/migrations/goose/migration.sql.tmpl) 生成 `database/migrations/<方言>/00001_<变更名>.sql`。使用固定宽度递增编号，保证字典序和数字顺序一致。已有命名优先。MySQL 目录为 mysql，PostgreSQL 为 postgresql。单方言仅保留对应目录。按依赖顺序处理表、索引、后置外键、视图。重复生成先比对已覆盖的结构，仅为真实差异追加迁移。
2. 每个文件只含一个 `-- +goose Up`，将 {{UP_SQL}} 换成经审查的前向变更。可逆时在同文件的 `-- +goose Down` 下替换 {{DOWN_SQL}}，逆序处理依赖。回滚可能丢失数据时写明风险，不能安全回退就移除整个 Down 段，在 README 标明禁止 down 和恢复方案，不能用空语句伪装可逆。每条语句用分号结束。过程体内有分号时用 `-- +goose StatementBegin` 与 `-- +goose StatementEnd` 包裹单个完整语句。不要混入客户端 DELIMITER、查询模板、测试夹具或 DSN。
3. PostgreSQL 仅在语句要求事务外执行时（如 CREATE INDEX CONCURRENTLY）将其单独成文件，在 Up 之前写 `-- +goose NO TRANSACTION`。MySQL DDL 有隐式提交，拆分高风险操作，说明中途失败后如何核查和恢复，不承诺事务回滚 DDL。
4. sqlc 的 schema 指向所选方言的迁移目录，只分析 Up。用 `sqlc compile` 和 `sqlc generate` 检查最终结构，不能把 Down 当作变更脚本。遇到工具无法解析的特殊 DDL 时，明确维护方法和一致性验证后才使用单独的分析快照。GORM 使用相同迁移结果核对实体映射。

## 验证和交付

- 在应用根目录，设置 GOOSE_MIGRATION_DIR 为实际相对目录，运行 `goose validate` 静态校验文件。数据库连接使用独立环境变量 GOOSE_DBSTRING，GOOSE_DRIVER 为 postgres 或 mysql。MySQL 按连接约定启用 parseTime=true。不要把 DSN 写进命令参数、日志或仓库，不复用生产凭据。
- 在已授权的空白隔离库运行 `goose status`、`goose up`、再次 `goose up`、`goose version`，核对版本、实际对象和 API。仅在可丢弃且确认可逆的测试库做 `goose down` 后再 `goose up`，检查依赖恢复。已有项目还要验证从上一版本升级。没有隔离库时只做静态检查并说明范围。
- 应用 README 写明实际目录、工具版本、驱动、静态检查、显式升级、回退条件、隔离库测试顺序和风险。AGENTS.md 记下结构来源及历史只追加的规则。部署时由单独的迁移步骤执行，服务使用最小运行权限。
