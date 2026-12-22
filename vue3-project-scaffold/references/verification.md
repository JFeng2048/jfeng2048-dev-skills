# 验证与交付

1. 确认 Node 满足 package.json 的 engines，按项目锁文件选包管理器。模板使用 pnpm。初次安装执行 `pnpm install`，提交生成的 pnpm-lock.yaml，复现时执行 `pnpm install --frozen-lockfile`。检查依赖脚本提示，避免批量批准。模板禁用 @parcel/watcher 安装脚本，使用支持平台的预编译包。
2. 执行 `pnpm check`，包含 ESLint、Stylelint、vue-tsc、Vitest 和 Vite 生产构建。格式化使用 `pnpm format`。若采用其他包管理器，同步修改脚本、文档、Playwright 启动命令和 AGENTS.md。已有项目优先沿用等效命令。预发布运行 `pnpm build:staging`。检查不同构建输出目录没有互相混用。
3. 模板 ESLint 检查外部样式路径和内容、静态内联样式、公共组件导入、View 中的原生 dialog 或 role="dialog"、代码长度预警。Vitest 检查 src 中样式文件的目录及组件样式入口是否重复引用。Stylelint 检查 SCSS。样式选择器范围、是否滥用动态 style、拆分边界与复用质量仍需人工检查。已有项目分批迁移时只对新范围启用严格检查，保持已有有效规则。默认同时检查语言键、路由、正式包的 Mock 模块泄漏和静态循环依赖。按需增加 [视觉回归和可访问性检查](deployment.md)。
4. 用 tests/testdata 的多组输入验证关键行为。组件测试通过用户操作断言界面变化，接口测试覆盖错误、空数据、并发与过期响应。替换示例页面时同步替换示例数据和断言，保留通用样式检查。新增页面后检查从已有导航可达、刷新和回退正常、没有重复路由或公共组件副本。
5. `pnpm exec playwright install chromium` 准备浏览器，或在已有 Chrome 的环境指定 `PW_CHANNEL=chrome`。关闭同一项目的重复开发服务器后运行 `pnpm test:e2e`，验证 1440×900 与 375×812 的真实操作。检查长文案、国际化、键盘、焦点、溢出、可见反馈和控制台，修复后重测。
6. 有接口时运行 `pnpm dev:mock`。默认内存模式下检查 HTTP 的 X-Data-Source 响应头与未注册路径 404。浏览器模式下通过实际页面检查场景、角色、存储恢复和重置。空白模板未注册业务路径。用真实目标页面替换布局预览断言。检查开发代理没有触达真实后端，生产构建无模拟路由和数据。联调后在移除 mock 的项目上重跑 `pnpm check`、`pnpm test:e2e` 和默认启动验证。浏览器测试不能代替真实 HTTP 联调。
7. 交付静态原型时执行 `pnpm test:mock`，它会重新构建、预览并用 Playwright 验证 dist-mock/。page.route 仅观察并阻止意外网络流量，禁止伪造成功响应。若项目通过 fetch 加载静态资源，精确放行本地资源路径，仍拦截业务请求、外部提交与未授权 WebSocket。按实际页面调整 mock/tests，断言加载、关键操作、刷新和无真实业务请求。用普通静态服务器再验证目标子路径，确保资源无 404。检查正式 dist/ 不含 Mock 数据和处理器，两个目录互不覆盖。
8. 交付前确认 AGENTS.md 位于应用根目录，配置、命令和锁文件与项目一致。仅检查过静态代码时明确标明未验证的运行行为。
