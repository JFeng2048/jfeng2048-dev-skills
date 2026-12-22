---
name: sql-to-go-restfulapi-scaffold
description: 从 MySQL 或 PostgreSQL 的 DDL、视图、物化视图和查询 SQL 生成或增量维护可运行的 Go REST API。支持 net/http 或 Gin 搭配 sqlc 或 GORM，按业务三层分包、CRUD、跨表事务、只读报表、条件分页、软删除与外键约束，配套 Zerolog、Goose 迁移、JWT、国际化、Swagger 和包内数据驱动测试。
---

# 从 SQL 生成 Go API

按用户要求在目标项目交付代码、可运行测试和文档。仅请求分析或设计时遵守该范围。读取 SQL 和设计资料，选取模板并补齐实现，无需自定义生成脚本。项目不预设业务表、角色、字段编码或接口资源。

## 确定输入、权限和归属

- 先读已有 AGENTS.md、README、go.mod、配置、路由、业务包与设计文档。用户要求优先，已有项目保护原有外部契约。新建项目参考 [生成默认值](assets/config/defaults.yaml)，按实际项目落实配置，不将此文件作为运行时依赖。
- 新建项目默认 Go 1.27、nethttp、sqlc。分别确定 project.http（nethttp 或 gin）及 project.data_access（sqlc 或 gorm）。显式要求优先，其次是项目现状，再取默认值。旧 project.orm 仅在未指定 data_access 时作为别名，合并默认值前解析。已有技术栈不因默认值变化而迁移。未知选项或相互矛盾的项目证据先核实。
- 数据库由项目管理时先按 [迁移规则](references/migrations.md) 确定 DDL 来源。新建项目默认用 Goose SQL 迁移，sqlc 直接读取对应方言的迁移目录。保留已有历史，禁止应用启动时自动改表。
- 使用 sqlc 时先读 [sqlc 生成规则](references/sqlc.md)，新项目在根目录写 sqlc.yaml，源查询放 `internal/repository/<业务>/sql/`，使用官方 `sqlc generate` 输出到 `internal/repository/dbgen/`。检查生成参数位宽和空值，按真实签名适配仓储，禁止手改生成包。使用 GORM 时只合入 [GORM 基础设施](assets/data/gorm/internal/)，按实体生成 Model。每个项目只选一套数据访问模板及其驱动，不交叉复制依赖或测试。
- 汇总多份输入，区分 **可写实体、只读投影和变更脚本**。按迁移顺序合并同一方言的变更。不同引擎的等价定义对应同一资源。按 [数据库语义](references/schema.md) 确认键、可写字段、默认值、关联动作、软删除、可见范围和证据。读入 SQL 不授权执行数据库变更。
- 遇到视图、物化视图、独立 SELECT、CTE、UNION、窗口函数或原生 SQL 时先读 [只读查询](references/queries.md)。仅有查询也可生成只读接口，不要求先提供建表语句。不得从查询推断写入权限、主键和级联规则。确实影响授权、误删或结果正确性的缺口先核实现有资料，仍有歧义时明确询问并继续不受影响的工作。
- 按每个操作建立「接口 → 业务主体或独立用途 → 业务包 → 读写权限」映射，再决定文件。**有主要业务主体就留在该主体的包**。同一批 SQL 同时支撑主体详情和独立总览时，分别生成主体包与总览包，不能因为共用数据源而合并。多表、SQL 长度、是否为视图和表名组合都不决定归属。

## 落地

1. 按 [项目结构与边界](references/project.md) 组织模块化单体。业务调用固定为 Handler → Service → Repository。每个业务包分别落到 internal/handler/v1、internal/service、internal/repository 和 internal/dto 下。Service 在本包的 `<业务>_repository.go` 声明小接口，在 `<业务>_service.go` 提供业务操作与事务编排。Repository 提供具体实现，允许跨表持久化和复杂查询。技术设施归入 infra。默认不创建独立的 usecase、query 或接口层。
2. 按 [接口与查询](references/api.md) 为可写实体生成适用的 CRUD 和条件分页，为只读资源仅实现已确认的读取能力。按 [基础设施与认证](references/platform.md) 装配连接池、Zerolog 请求日志、中间件、JWT 和生命周期。遵循 [响应与多语言](references/response.md)，统一 HTTP 状态、五位业务码、请求 ID 和翻译。单引擎保留目标驱动，双引擎共用业务逻辑，在仓储内适配方言。
3. 按 [Router 生成规则](references/routing.md) 检查已有路由并选择 gin 或 nethttp，合入对应 HTTP 模板。在 `internal/router/router.go` 装配全局 Middleware、`swagger.go`、`health.go` 和 `v1/router.go`。V1 只汇总模块。每个 `internal/router/v1/{module}/` 初始仅生成 `router.go` 和 `{module}_resource.go`。新增业务只从 V1 接入，不预拆、不重复注册。保留既有路径、方法、Swagger、Health Check、JWT 及错误协议。
4. 从 [通用模板](assets/templates/) 只选需要的文件，保留相对路径，替换 `{{MODULE}}` 并去掉 `.tmpl` 后缀。按实际路径、语言和配置适配。新建应用将 [开发规范模板](assets/templates/AGENTS.md.tmpl) 写为应用根目录的 **AGENTS.md**，已有规范按实际改动合并，保留手写约定。业务示例仅按需适配，不保留示例名、未渲染标记或空实现。
5. 按 [测试与文档](references/verification.md) 生成包内 testdata、Go 测试、Swagger 和实际项目的架构文档。检查生成结果并修复可解决的问题。
6. 在**生成的 Go 项目根目录**用 [应用 README 模板](assets/templates/README.md.tmpl) 写入中文 `README.md`，保留英文技术术语。根据最终文件清单、已注册的路由、实际配置和验证结果填写七节，完整展开项目结构并逐文件说明。用实际技术栈表格行替换 `{{TECH_STACK_ROWS}}`，注明用途、模块路径、版本和使用阶段，区分运行依赖与 CLI。按项目填写 `{{DATA_ACCESS}}`、`{{MIGRATIONS}}` 和 `{{LOGGING}}`，没有启用的能力移除对应段落。将 `{{ROUTER_CONTRACT}}` 替换为所选框架、前缀、文档及探针实际路径与保护范围。应用文档面向使用和维护该服务的开发者。不要复制技能介绍、安装命令、其他项目的示例目录或未启用的模块。已有项目仅更新受影响的内容，保留手写说明。

仅追加接口时也要检查实际目录和方法是否符合上述映射。每个被测包从本包 `testdata/*.json` 加载用例。没有既有响应实现时复用模板。参数错误与数据库故障分开处理，禁止将仓储错误原文作为 HTTP 400 或直接返回给客户端。核验成功、拒绝和失败路径。

## 增量维护与交付

按差异调整字段、约束、投影别名、可见范围、业务归属、接口、测试和文档。不得因包名约定批量重排已有项目。迁移旧结构时同步改动引用和装配，确认没有使用者后才移除原实现。对破坏性变更说明兼容策略。重复执行相同需求不应重复注册路由、定义接口或覆盖手写代码。

交付时列出资源归属、允许的操作、事务与删除策略、待确认假设、启动与测试命令、Swagger 地址及验证结果。明确说明未实测的数据库、外部系统和流程。
