# 视图、只读投影和原生 SQL

## 判断能否输出只读 API

- 识别 CREATE VIEW、CREATE OR REPLACE VIEW、目标引擎支持的 CREATE MATERIALIZED VIEW，以及独立 SELECT、WITH/CTE、UNION、窗口函数和复杂聚合。注意带限定名、引用标识符、显式视图列名与同名别名。已有视图可直接引用。仅有查询时保留为静态 SQL 输入，不自动建表、建视图、执行刷新或建索引。
- 审查完整语句与所有 CTE、函数和子查询。顶层出现 SELECT 不能证明只读。排除写入型 CTE、SELECT INTO、文件导出、锁定读、过程调用、带副作用的函数及多语句混入。无法确认安全时不执行、不开放该操作，说明需要核实的部分。请求不能提交整段 SQL、表名或任意 SQL 片段。运行时使用最小必要权限。
- 以最终结果的粒度推导投影。逐列明确别名、可空性和实际驱动返回类型。检查重复列名、LEFT JOIN 产生的 NULL、SUM/AVG 精度、计数宽度、窗口排序与 UNION 类型合并。无法推导的字段查现有类型或索取结果描述，不能凭别名发明主键或写操作。
- 视图和结果投影默认仅生成 GET 列表与适用的筛选、排序、分页。只有已确认、稳定且能唯一定位结果的键才生成 GET 详情。ROW_NUMBER、聚合值和某张源表的主键都不能自动视为结果标识。即使视图在引擎层可写，也须用户明确要求且验证写入映射才增加写操作。物化视图说明刷新责任和时效，读取 API 不隐式刷新。

## 放到哪里

按 [归属判断](project.md#如何找业务包) 选择业务。已归属的查询在对应仓储包的 `*_query.go` 或按意图命名的文件中增加方法，必要时在同包拆 `*_statistics.go`、`*_scope.go`。以展示为目的的查询可返回 DTO，加载后还要修改的实体使用仓储的实体读取方法。无明确单一主体的独立视图或报表仍按 Handler → Service → Repository 三层组织，不生成独立 Query 层或专用接口目录。

## SQL 与分页

1. sqlc 按 [专用规则](sqlc.md) 生成具名 SQL 和类型化方法，同一查询无需再 go:embed。以下嵌入规则适用于 GORM 和手写 SQL。简单语句可在仓储方法内使用 GORM 或静态参数化 SQL。较长查询放 `internal/repository/<业务>/sql/*.sql`，在同包 Go 文件以 `//go:embed sql/name.sql` 嵌入。不同引擎只有确有语法差异才各写 .mysql.sql 和 .postgres.sql，按受信的驱动类型选择，拒绝未知方言。GORM Raw 使用其绑定方式，原生 database/sql 使用对应驱动的占位符。
2. 对每个涉及权限、租户、软删除的来源，在正确的 JOIN 或过滤阶段加条件。聚合、窗口排名、UNION 各分支处理前先约束可见的源行。聚合后已丢失权限字段时，外层过滤无法补救，需调整投影、使用验证过的安全视图或暂停暴露。明确检查视图已内置的范围。OR 分组、空关联、仅存在已删关联时的行为都要测试。
3. 区分源行过滤与结果过滤。保持 GROUP BY、HAVING、DISTINCT、UNION 去重、窗口和原查询本身的 Top N 语义。可以安全嵌套时，以相同参数的完整结果作为派生表，外层 COUNT(*) 统计结果行，数据查询只在最外层加入展示排序和分页。禁止简单替换 SELECT 列或用正则剥离嵌套 ORDER BY。原生 SQL 不能嵌套时分别写等价的计数和数据语句。
4. 排序必须使用白名单和稳定的结果级平局条件。没有可证明的稳定顺序则列出缺口，不伪造 ID 或承诺稳定翻页。使用目标引擎验证绑定、过滤、计数、空页和相同排序值下的翻页。

## 可选的三层参考实现

[通用只读示例](../assets/patterns/readonly/internal/) 和 [Gin Handler](../assets/patterns/readonly/gin/internal/handler/v1/resource/resource_handler.go.tmpl) 或 [net/http Handler](../assets/patterns/readonly/nethttp/internal/handler/v1/resource/resource_handler.go.tmpl) 只演示一组分组结果的筛选与分页，不属于默认项目文件。仅在适用时按以下方式适配。

- 将目录、文件名前缀、包声明、import 和测试包中的 resource 替换为目标业务名。已有包追加方法和接口，不重定义 Handler、Service、Repository 或覆盖已有文件。替换 `{{MODULE}}`，去掉 .tmpl 后缀。
- sqlc 仅复用 DTO、Service、HTTP 适配和对应测试，移除 DTO 中的 GORM 标签，仓储与 SQL 使用 [sqlc 只读模板](../assets/data/sqlc/patterns/readonly/)。以下嵌入文件和 DryRun 测试仅供 GORM 使用。
- [嵌入文件](../assets/patterns/readonly/internal/repository/resource/sql/source.sql.tmpl) 中的 `{{READ_SQL}}` 必须替换为已审查的单条可嵌套查询，不含末尾分号。按真实投影改写示例中的 group_key、item_count、过滤字段、DTO、排序、校验和同包测试。示例假定分组键唯一、源数据可全部读取。若有权限条件，Service 从可信身份确定范围，并将绑定值传到仓储中的 db.Raw(sourceSQL, args...)，不要拼接输入。
- 在 app 中以 `repo.NewRepository(db)` → `svc.NewService(repoInstance)` → `handler.NewHandler(serviceInstance, limits, writer)` 装配。按 [Router 生成规则](routing.md) 使用只读 Resource 注册 GET，并通过 V1 入口接入模块。沿用对应的路由保护，补齐真实 Swagger 注释，验证无多余写路由。不要照搬示例字段、路由或默认权限。
- 参考 [仓储测试](../assets/patterns/readonly/internal/repository/resource/resource_repository_test.go.tmpl) 的 GORM DryRun 检查绑定与计数范围。从真实仓储提取同一个过滤和分页构造方法，在 DryRun 中用 Count 或 Find 读取 Statement.SQL 和 Vars。不要复制查询另测，也不要在 DryRun 调用需要实际游标的 Scan。单引擎只保留对应测试驱动。示例源查询没有绑定参数，增加源过滤时同步断言实际参数与顺序。DryRun 不验证方言能否执行，集成测试另用目标数据库。
