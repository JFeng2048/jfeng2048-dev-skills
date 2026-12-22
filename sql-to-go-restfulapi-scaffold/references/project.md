# 三层业务分包

默认单进程，共用连接池，构造函数注入。以下 `<业务>` 表示稳定的业务能力名。优先使用简短小写 Go 包名，文件名可用下划线，已约定的命名优先。首个业务就按包组织，不等待文件变长才迁移。

```text
AGENTS.md                                      项目长期约定
cmd/api/main.go                                启动、信号、退出码
internal/app/                                  依赖装配、生命周期
internal/config/                               配置与启动校验
internal/router/router.go                      根入口、全局中间件和各入口装配
internal/router/swagger.go                     Swagger 文档路由
internal/router/health.go                      Health Check 路由
internal/router/v1/router.go                   V1 模块清单和统一注册
internal/router/v1/<业务>/router.go            模块的 Resource 注册入口
internal/router/v1/<业务>/<业务>_resource.go   HTTP 方法、路径与 Handler 绑定
internal/middleware/                           HTTP 入口能力
internal/handler/v1/<业务>/
    <业务>_handler.go                          HTTP 请求、调用、响应
    <业务>_handler_test.go
    testdata/
internal/service/<业务>/
    <业务>_service.go                          对外业务操作和编排
    <业务>_repository.go                       本包消费的仓储接口
    <业务>_service_test.go
    testdata/
internal/repository/<业务>/
    <业务>_repository.go                       具体数据访问实现
    <业务>_query.go                            条件、关联和结果投影，按需
    <业务>_statistics.go                       统计，按需
    <业务>_scope.go                            复用查询条件，按需
    sql/                                       长查询和引擎方言文件，按需
    <业务>_repository_test.go
    testdata/
internal/dto/<业务>/                            请求、响应、过滤条件、结果类型、转换
sqlc.yaml                                      sqlc 模式的 schema、queries 和输出包
internal/repository/dbgen/                     sqlc 自动生成的持久化结构和查询
internal/model/                                GORM 模式的持久化实体
internal/infra/                                database、logger、cache、storage、httpclient 等
internal/shared/                               errcode、response、pagination、auth、patch 等
configs/                                       非敏感环境配置
database/migrations/<方言>/                    Goose SQL 迁移，按项目管理范围生成
api/                                           生成的 Swagger 产物
test/{testutil,fixtures,integration,e2e}/       公共测试工具、初始数据与跨包场景
deployments/                                   容器化与部署资源
docs/                                          架构、开发约定、接口和错误码
```

按 [Router 规则](routing.md) 选择一种 HTTP 实现，按业务目录注册接口。只创建有实际用途的文件。一个操作可留在已有文件。再复杂时先在当前包内按行为拆文件，保持对外类型简洁。不要为每张关联表注册路由、创建四套空包或复制同一个结构。

## 如何找业务包

先看发起操作的人要查看或修改什么、现有路由与授权对象、结果对谁有意义，再看表结构。同一批表可以参与不同业务。下列名称只解释归属规则，不作为默认实体生成。

| 需求 | 归属及理由 |
| --- | --- |
| 在用户详情查看该用户的订单和消费汇总 | user 包，查询放 repository/user/user_order.go 或 user_statistics.go，主体仍为用户 |
| 在订单列表展示下单人 | order 包，读取结果面向订单 |
| 已有业务中使用一个 SQL 视图优化列表 | 继续使用原 Handler、Service、Repository，按需替换查询实现 |
| 跨多个业务的独立经营概览，没有单一主体 | 按概览用途新建独立业务包（例如 overview），可仅有 GET、结果 DTO 和查询仓储，不需要实体表 |
| 仅为新查询提供公共选择条件 | 在负责读取的 Repository 包内复用，不新增业务层 |

无明确归属也无清楚用途时，先查注释和调用场景，必要时询问。禁止按 JOIN 表名串联命名或把所有复杂查询塞进一个杂项包。

## 依赖和代码边界

- Handler 绑定校验输入，将可信身份和 request.Context() 传给 Service，转换 HTTP 响应。不能调用仓储或数据库。路由只注册 Handler。Service 不接收 gin.Context 或 http.Request，不拼 SQL 或传递数据库句柄、dbgen 类型。
- Service 在自己的 `<业务>_repository.go` 中仅声明需要的方法，通过这些接口使用不同业务的仓储，由 app 注入具体实现。用现有方法实现跨包小接口。若只需要查存在性，就不要依赖完整 CRUD。多仓储协作、复杂校验和跨业务流程仍放 Service，确有独立业务时增加同级业务包。禁止引入循环依赖。
- Repository 负责实体或聚合的读取与持久化、列表、统计、投影与原生 SQL。接口由 Go 隐式满足，仓储不导入 Service、Handler 或 Gin，不决定业务流程。读取结果与过滤条件用同一个 dto 子包的具名类型。DTO 不反向导入 Handler、Service、Repository。不直接把持久化 Model 返回给客户端。
- infra 只提供技术能力，数据库选择、池、通用事务执行、技术错误识别留在 infra/database。该包不包含表名、业务仓储、权限或业务码。技术错误结合操作语义在业务侧分类，HTTP 边界映射成响应。现有模块间的通用能力留在 shared，只有语义一致、共享演进且有明确职责时才提取。不要生成 utils、helper、common、base、global 等杂项包，不通过 shared 搬运循环依赖。业务错误和枚举留在业务包。
- app 组装依赖。同名包用导入别名，例如 repo、svc、handler。测试使用接口替身。不要建立平行的持久化层、读模型实现层或单独的 Repository 接口目录。既有项目按其生命周期逐步调整。

## 事务所有权

单条写可依赖数据库原子性。同一聚合的主表和明细可由一个仓储方法一起保存，独立调用需保证原子性。业务上相互独立的记录不能因存在外键被任意级联修改。

多仓储写入由 Service 确定整次操作的边界。技术执行选择 [sqlc 事务模板](../assets/data/sqlc/internal/infra/database/transaction.go.tmpl) 或 [GORM 事务模板](../assets/data/gorm/internal/infra/database/transaction.go.tmpl)。在 Service 包声明仅含所需接口的 Stores 和回调类型，app 用同一事务句柄构造它们，示意如下。

```go
// service 包
type Stores struct {
    Primary PrimaryWriter
    Related RelatedWriter
}
type Within func(context.Context, func(Stores) error) error

// app 装配，GORM 项目将回调参数改为 *gorm.DB
within := database.Within(db, func(tx *sql.Tx) svc.Stores {
    return svc.Stores{
        Primary: primaryrepo.NewRepository(tx),
        Related: relatedrepo.NewRepository(tx),
    }
})
```

调用 `s.within(ctx, func(stores Stores) error { ... })`。参与本次事务的读、写、关联校验和锁定都用回调传入的仓储。下游复用这些实例，不能调用根连接绑定的事务执行器另开事务，不能从全局连接池读取。仓储需要独立和组合调用时，拆出事务内执行逻辑，确保外层调用不独立提交。任一步失败向外返回错误，提交成功才响应成功。固定加锁顺序。跨独立实例或外部系统不假设本地事务能覆盖，按需求设计提交后的通知和补偿。
