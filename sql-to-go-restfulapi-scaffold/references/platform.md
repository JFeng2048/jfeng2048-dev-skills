# 基础设施与认证

## 启动与部署

- 新项目默认 Go 1.27、Go Modules、net/http（可选 Gin）、sqlc（可选 GORM）、Viper、Zerolog、validator、golang-jwt/jwt。按目标 Go 工具链选择兼容版本并锁进 go.mod、go.sum。已有实现按约定适配。新项目提供配置结构、可用的开发默认值、示例环境变量、README 和忽略本地秘密的 .gitignore。配置优先级为环境变量、环境文件、基础配置、默认值。用显式键绑定和启动校验防止遗漏环境变量。DSN、签名密钥等通过环境或密钥服务获取。
- 技术初始化放 internal/infra 下，以 database、logger、cache 等分包。按 [sqlc 规则](sqlc.md) 或 [GORM 连接池模板](../assets/data/gorm/internal/infra/database/database.go.tmpl) 选择现有驱动，不自行实现驱动。单引擎项目裁掉未用驱动和配置分支，双引擎共用同一套 Service 接口。只在方言、错误分类或性能确有差异时局部适配。配置 DSN 的连接超时以及 Ping 超时，双引擎项目按配置分支且拒绝未知值。配置连接池、时区、超时、慢查询脱敏。启动时限时 PingContext，失败退出。只在已授权的隔离库执行测试建表。应用启动不自动改表。不引入业务未使用的 Redis、消息队列等外部依赖。
- 将地址、超时、请求体上限、可信代理、跨域来源、分页和语言注入组件。配置 http.Server 的读取、写入及空闲超时，将请求取消传给 DB。区分存活与就绪检查，后者限时检查必要依赖。收到退出信号后先停止接收流量，再限时 Shutdown，关闭连接池，按需刷新自管的缓冲输出。
- 默认提供多阶段 Dockerfile 和能启动所选数据库的 Compose、健康检查与初始化说明。双引擎用不同 profile 或单独文件，使用显式测试库与临时卷。已有部署文件只改所需部分。禁止写入真实密钥和固定管理员密码。

## 结构化日志

- 新项目用 [Zerolog 模板](../assets/templates/internal/infra/logger/logger.go.tmpl) 创建应用级日志器。将 logging.level、format、output 映射到 logger.Config，在 bootstrap 中调用 `base, err := logger.New(cfg)` 并检查错误。默认 info、json、stdout。可选 debug、warn、error，console 或 stderr。显式绑定环境变量 LOG_LEVEL、LOG_FORMAT、LOG_OUTPUT。标准输出无需 Sync 或 Close，只有项目自行持有的缓冲输出才在退出时刷新。
- 通过已有 router.New 的 global 参数传入一次 `middleware.AccessLog(base)`，位于 RequestID 之后、Recovery 之前。选择 [Gin](../assets/http/gin/internal/middleware/access_log.go.tmpl) 或 [net/http](../assets/http/nethttp/internal/middleware/access_log.go.tmpl) 适配。下游保留请求上下文，通过 `zerolog.Ctx(ctx)` 写入带同一 request_id 的事件。不要修改全局 Logger、重复记录访问日志或在 Service 接口中传日志器。只记录模板路径，未知路由不回退到原始 URL。流式输出和连接升级需保留底层 Writer 能力并做回归。
- GORM 使用 [日志适配器](../assets/data/gorm/internal/infra/logger/gorm.go.tmpl)，将 `logger.GORM(base, slowThreshold)` 传给 database.Open 的第三个参数。按实际配置选择慢查询阈值，非正值关闭慢查询告警。不要展开 SQL、参数或原始驱动错误。sqlc 项目不复制 GORM 适配器。已有项目复用现有日志约定，按需调整模板、测试和依赖。
- 在应用 README 记录实际输出、级别、格式、请求 ID 和配置覆盖方式，AGENTS.md 记录脱敏和上下文约定。

## 请求链

根据 [Router 规则](routing.md) 选择 [Gin Middleware](../assets/http/gin/internal/middleware/http.go.tmpl) 或 [net/http Middleware](../assets/http/nethttp/internal/middleware/http.go.tmpl)。net/http 保留标准 Handler 签名和请求上下文，使用有类型的上下文键传递身份。生成请求 ID 后装配访问日志、Recovery、超时、请求体限制、CORS、限流及路由级鉴权。响应器初始化一次。恢复 panic 时检查是否已写响应，仅在尚未提交时写 50000。日志记录请求 ID、模板路径、状态、耗时和脱敏错误。避免记录密码、Authorization、Cookie、完整查询串或原始请求体。应用级限流返回 42900。跨域认证只允许配置的可信源。禁用未使用的代理信任。

## JWT

[访问令牌模板](../assets/templates/internal/shared/auth/jwt.go.tmpl) 适合同服务签发与验证。配置来自可信来源，HS256 使用至少 32 字节随机密钥。按既有身份体系可替换为公钥验证，固定算法、颁发者、受众和密钥来源。不要由令牌任意选择算法或远程密钥。鉴权中间件解析 Bearer，校验签名、类型、期限、主体并按需检查撤销状态。通过可信上下文传入身份，服务层校验租户、资源归属和权限。区分未登录、过期、无效、无权限。

- 有账户和会话能力时接入登录、刷新、退出。验证已有密码哈希策略，新密码用带盐的自适应哈希。访问令牌短效。刷新令牌独立随机生成，只存摘要、会话归属、到期和撤销状态。事务内单次消费并轮换，重放时撤销同一会话族，注销时失效。要求即刻失效的访问令牌按 jti 或会话版本检查。测试并发刷新只有一次成功。
- 未提供身份体系时保留签发、验证及模块或单个操作的 Middleware 接入能力，给出如何接入现有颁发者和开发环境验证受保护接口的步骤。不要凭空建用户表、假登录或绕过认证。明确路由保护范围。关闭 JWT 时同时移除无用依赖和 Swagger 声明，已要求保护的路由不能静默公开。
