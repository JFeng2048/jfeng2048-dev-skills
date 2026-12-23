# 验证与交付

1. 确认 Node 满足 package.json 的 engines，按项目锁文件选包管理器。模板使用 pnpm。初次安装执行 `pnpm install`，提交生成的 pnpm-lock.yaml，复现时执行 `pnpm install --frozen-lockfile`。检查依赖脚本提示，避免批量批准。模板使用支持平台的 @parcel/watcher 预编译包，并禁用该依赖和 core-js 的安装脚本。
2. 执行 `pnpm check`，包含 ESLint、Stylelint、vue-tsc、Vitest、测试构建和生产构建。格式化使用 `pnpm format`。若采用其他包管理器，同步修改脚本、文档、Playwright 启动命令和 AGENTS.md。已有项目优先沿用等效命令。检查项目根目录三份环境文件、`pnpm dev` 的开发配置、`pnpm build:test` 的 dist-test/ 与 `pnpm build` 的 dist/。通过实际 HTTP 客户端核对各模式的目标地址，确认测试与生产产物不会互相覆盖。
3. 模板 ESLint 检查外部样式路径和内容、静态内联样式、公共组件导入、View 中的原生 dialog 或 role="dialog"、代码长度预警。Vitest 检查 src 中样式文件的目录及组件样式入口是否重复引用。Stylelint 检查 SCSS。样式选择器范围、是否滥用动态 style、拆分边界与复用质量仍需人工检查。已有项目分批迁移时只对新范围启用严格检查，保持已有有效规则。默认同时检查语言键、路由、构建产物中的模拟范围与测试模块泄漏和静态循环依赖。按需增加 [视觉回归和可访问性检查](deployment.md)。
4. 用 tests/testdata 的多组输入验证关键行为。组件测试通过用户操作断言界面变化，接口测试覆盖错误、空数据、并发与过期响应。替换示例页面时同步替换示例数据和断言，保留通用样式检查。新增页面后检查从已有导航可达、刷新和回退正常、没有重复路由或公共组件副本。
5. `pnpm exec playwright install chromium` 准备浏览器，或在已有 Chrome 的环境指定 `PW_CHANNEL=chrome`。关闭同一项目的重复开发服务器后运行 `pnpm test:e2e`，确认测试服务使用 test 模式，验证 1440×900 与 375×812 的真实操作，再用 [视口检查](../assets/templates/project/tests/e2e/product-ui.spec.ts) 覆盖 320 至 1920 像素的七个宽度。按实际页面替换测试中的示例定位器。检查长文案、国际化、键盘、焦点、溢出、可见反馈和控制台，修复后重测。
6. 用 `pnpm dev` 在同一页面验证已接入与未接入操作。通过 Network 或受控服务端日志核对真实目标和调用次数。模拟操作应在浏览器内返回契约数据，用请求计数验证没有发往服务端。覆盖同路径不同方法、固定路径与动态 ID、查询参数、真实失败不回退、Mock 失败不发网络请求。接通 A 时确认 A 的登记、专属数据与引用已删除，B 仍可用。清理最后一个操作后在没有 mock/ 的项目复跑 `pnpm check` 与 `pnpm test:e2e`。
7. 用 `pnpm build` 和 `pnpm preview` 重测相同操作与刷新。检查产物只含仍需的演示数据，无测试夹具、敏感内容或模拟专用界面。交付无后端静态原型时对所有演示路径阻止并报告意外请求，不伪造成功响应。混合页面核对真实服务清单，未获授权不执行真实写入。按需验证子路径、模拟存储和异常场景。
8. 交付前确认 AGENTS.md 位于应用根目录，配置、命令和锁文件与项目一致。仅检查过静态代码时明确标明未验证的运行行为。

## 长文本验收

- 用 [测试数据](../assets/templates/project/tests/testdata/long-text.json) 或真实字段的脱敏长值覆盖中文、含空格的英文、无断点标识符和短值。针对实际页面增加回归用例，至少验证最窄可用列、桌面、手机，以及侧栏展开或缩放后空间不足的状态。
- 参考 [Playwright 用例](../assets/templates/project/tests/e2e/text-overflow.spec.ts)。模板夹具只验证基础样式。业务页改用真实表格组件和数据，等待字体与数据就绪。检查图标、文字块、相邻列和操作区的边界。换行文本可通过 Range.getClientRects() 检查实际行框。省略文本应有可用宽度和正确裁剪，不能把有意省略的 scrollWidth 大于 clientWidth 当成错误。
- 通过键盘和点击验证查看全文、收起或返回。检查展开后行高、下一行、固定列和按钮的点击命中。局部横向滚动时验证两端均可访问，滚动不能扩散到页面。仅断言 document.scrollWidth 或仅检查 DOM 中存在全文都不够。

## 模块与界面一致性

- [ESLint 依赖规则](../assets/templates/project/tooling/boundaries.js) 检查别名与相对导入、Axios 使用范围、API 类型文件和跨模块出口。[模块测试](../assets/templates/project/tests/unit/modules.spec.ts) 检查 API 的 index.ts 与 types.ts，以及 Store 入口。检查 150 行的公共组件、API 请求与 Store 预警，200 行的 View、业务组件、Composable 和 API 类型预警。SCSS 接近 200 行时人工复核。确认拆分后没有循环依赖、重复状态或多余文件。
- 在 [接口交接测试](../assets/templates/project/mock/tests/parity.spec.ts) 中用相同响应比较两条路径，配合实际业务页验证来源变化前后的 DOM、可访问名称、操作和权限。测试替身只验证分发行为。真实联调另以授权服务验证，对页面、错误、空态、提示和标题检查是否泄露数据来源。提交工程时避免在测试以外保留任何测试业务。
- 按 [交互清单](ui-ux.md) 检查首载、加载完成、局部刷新、空集合、无匹配、失败重试、取消、权限失效、重复提交和表单恢复。对按需生成的 Store 验证并发乱序、清空、销毁和实例隔离。
