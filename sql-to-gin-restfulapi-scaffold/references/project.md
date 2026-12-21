# 项目结构与边界

参考 [Go 服务布局](https://go.dev/doc/modules/layout) 和 [project-layout](https://github.com/golang-standards/project-layout)。项目默认只有一个进程，多个业务共享数据库连接池。仅为实际功能创建目录。

```text
cmd/api/main.go                 启动、信号和退出码
internal/app/                   初始化、依赖装配、生命周期
internal/config/                配置加载与校验
internal/router/                路由组、版本、模块注册
internal/middleware/            HTTP 入口能力
internal/handler/v1/            请求绑定、校验、调用与响应
internal/dto/<业务>/            输入、输出及查询参数
internal/service/<业务>/        业务规则、事务边界、同包单元测试
internal/usecase/<流程>/        复杂跨服务事务，按需
internal/repository/            实体持久化、单表条件操作
internal/query/                 多表读模型、统计与列表
internal/model/                 数据库实体，映射实际表名
internal/infrastructure/        数据库、日志、缓存等适配器
internal/shared/                业务码、响应、认证、分页、校验
configs/                        可公开的默认配置和环境差异
database/                       按方言组织原始结构或迁移
api/                            生成的 Swagger 产物
test/{testdata,testutil,integration}/
deployments/                    容器化文件
docs/                           接口示例、业务码表和业务假设
```

仅将有对外复用需求的库放进 `pkg/`。模块按业务增长再拆文件，避免为单条 CRUD 生成空层。用构造函数注入依赖，接口放在消费方，尽量小。Handler 将请求的 `context.Context` 传下去，领域逻辑不依赖 Gin。Service 返回类型化错误，翻译在 HTTP 边界做。

## 三种调用方式

- 创建用户时，UserService 注入 DepartmentReader 和 UserWriter。检查父记录状态、保存用户在需要时共用事务。无需同进程 HTTP 调用。
- 按部门名查用户时，UserService 调 UserQuery。按业务选择 JOIN 或批量加载，用独立 DTO 返回所需字段。不要把关联实体直接序列化。
- 下单扣库存时，Checkout 统一开启事务。单条条件更新限定库存充足并检查影响行数，随后写主表和明细。任一失败返回错误回滚，提交后才报告成功。使用固定加锁顺序。跨服务引用形成环时提取窄接口或把操作上移到编排层。

使用 GORM 时，可让事务适配器从事务句柄现场构造所有仓储，签名按业务裁剪。

```go
func (s Store) Within(ctx context.Context, fn func(Stores) error) error {
    return s.db.WithContext(ctx).Transaction(func(tx *gorm.DB) error {
        return fn(newStores(tx))
    })
}
```

在回调内所有相关读写都走传入的 Stores，不能回到全局连接池。业务分支返回错误才会回滚。外部消息等副作用在提交后处理，有可靠投递需求时使用同事务 outbox。独立的数据库实例间不能共享本地事务。
