# 环境、检查与可选交付

普通站点可直接交付 dist/。使用公开变量并按实际目标生成 .env.development、.env.test、.env.staging、.env.production，不能把真实密钥放进前端。环境决定真实服务地址。开发、预发布和正式构建都按 [接口清单](integration.md) 选择来源。pnpm build:staging 输出 dist-staging/。发布前逐项核实剩余 Mock、真实写入地址及评审开关，随包数据必须可公开。

## 可选质量检查

- 项目默认校验国际化键结构、样式边界、路由和构建模块。tooling/guards.ts 检查构建产物中测试模块、未启用的评审模块、模拟模块及 src 内静态循环依赖，不覆盖通过 public 直接复制的文件。检查 public 中的秘密与演示数据，按项目基线设置 Vite build.chunkSizeWarningLimit、首屏分包和资源预算。
- 大项目按需在开发依赖中安装 knip、jscpd，分别对未使用文件与重复代码检查。入口包括路由懒加载、动态注册、测试和构建配置。将报告与真实引用核对后再做清理，不自动删除文件。保留历史基线，避免为了过检查误删独立入口。
- 选用 [视觉和可访问性测试](../assets/templates/optional/tests/e2e/quality.spec.ts) 时复制到 tests/e2e，安装 @axe-core/playwright，按当前核心路径修改选择器。首次在稳定的浏览器、操作系统、字体、数据下运行 pnpm test:e2e --update-snapshots 并人工审核基线。以后正常运行 pnpm test:e2e。截图有差异先核查原因，禁止以重建基线掩盖回归。

## 部署与 CI

只在用户需要容器或流水线时合并 [部署模板](../assets/templates/optional/deployments/) 和 [CI 样例](../assets/templates/optional/ci/verify.yml.tmpl)。沿用已有平台，不擅自部署、推送镜像或触发外部发布。

1. 将 deployments/ 复制到项目根目录，dockerignore.tmpl 放到根目录并改名 .dockerignore。根据项目 Node、锁文件选择 pnpm 版本。默认需要 pnpm-workspace.yaml。构建时只暴露公开 API 前缀，禁止把 .env.local、私有凭证和测试夹具写进镜像。构建时包含未接通操作的模拟源码，避免容器构建静默把请求切换到真实服务。
2. 配置真实 API 绝对地址与 CORS，或让上游网关处理 /api。样例 Nginx 默认拒绝未配置的 /api，避免误返回 HTML。需要同源代理时以真实 upstream 和路径重写规则替换 return 404，验证路径、查询串、授权头和响应错误。子目录需同时调整 Vite base、Nginx 回退与静态路径。
3. 先运行 docker compose -f deployments/compose.yaml config，再按授权执行构建与启动，验证首页、深层路由刷新、缺失静态文件、缓存和 API 路由。示例仅绑定本机端口。原型同样托管 dist/，确认静态页面需要的真实接口可用。
4. 使用 GitHub Actions 时把 ci/verify.yml.tmpl 合并到 .github/workflows/verify.yml。默认只检查并归档正式构建。按平台选择受信任的 Action 版本。部署阶段需有明确目标、权限、验证和回滚策略。
